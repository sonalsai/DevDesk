import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import type {
  WorkspaceData,
  UserSettings,
  Task,
  Snippet,
  Project,
  FavoriteItem,
  HistoryItem,
  ViewType,
  ApiCollection,
  ApiRequest,
  ApiTab,
  ApiResponse,
  ApiHistoryItem,
  Environment,
  MockEndpoint,
  MockRequestLog,
  GraphQLRequest,
  WebSocketConnection,
  SseConnection,
  OpenApiDocumentRecord,
} from '../types';
import {
  loadWorkspaceData,
  saveWorkspaceData,
  migrateWorkspaceData,
  clearWorkspaceStorage,
  getDamagedCopy,
  INITIAL_WORKSPACE,
  STORAGE_KEY,
  TABS_KEY,
} from '../services/storage';
import { parseRoute, buildRoute } from '../services/route';
import { useToast } from '../hooks/useToast';
import { trimLogsToRetention } from '../services/logs/logService';
import { parseEnvFile } from '../services/config/envFileService';
import type { LogEntry, EnvFileRecord } from '../types';
import { WorkspaceContext } from './workspaceContextDef';

function createDefaultTab(request?: ApiRequest): ApiTab {
  const baseReq: ApiRequest = request || {
    id: `req-new-${Date.now()}`,
    name: 'Untitled Request',
    method: 'GET',
    url: 'https://jsonplaceholder.typicode.com/posts/1',
    params: [],
    headers: [
      { id: 'h-def-1', key: 'Accept', value: 'application/json', enabled: true },
    ],
    body: {
      type: 'none',
      rawText: '',
      jsonContent: '',
      formParams: [],
      multipartParams: [],
    },
    auth: {
      type: 'none',
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  return {
    id: `tab-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    requestId: request?.id,
    title: baseReq.name,
    isDirty: false,
    request: baseReq,
    response: null,
    isLoading: false,
  };
}

/** After its saved request is deleted, a tab becomes a new unsaved request, so Save still works. */
const unlinkTab = (tab: ApiTab): ApiTab => ({
  ...tab,
  requestId: undefined,
  isDirty: true,
  request: { ...tab.request, collectionId: undefined },
});

/** Open request tabs survive a reload; responses are not kept. */
function loadTabs(): { tabs: ApiTab[]; activeId: string } | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(TABS_KEY) || 'null');
    const isTab = (t: any) => t?.id && t.request?.headers && t.request.params && t.request.body && t.request.auth;
    return saved?.tabs?.length && saved.tabs.every(isTab) ? saved : null;
  } catch {
    return null;
  }
}

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { showToast } = useToast();
  const [data, setData] = useState<WorkspaceData>(() => loadWorkspaceData());
  const [hash, setHash] = useState<string>(() => window.location.hash);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => window.innerWidth < 900);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState<boolean>(false);
  const [scratchpadSaveStatus, setScratchpadSaveStatus] = useState<'saved' | 'saving' | 'idle'>('saved');

  // API client tabs
  const [apiTabs, setApiTabs] = useState<ApiTab[]>(() => loadTabs()?.tabs ?? [createDefaultTab(data.apiRequests[0])]);
  const [activeTabId, setActiveTabId] = useState<string>(() => loadTabs()?.activeId ?? apiTabs[0].id);

  useEffect(() => {
    try {
      const tabs = apiTabs.map((t) => ({ ...t, response: null, isLoading: false }));
      sessionStorage.setItem(TABS_KEY, JSON.stringify({ tabs, activeId: activeTabId }));
    } catch {
      // Storage full or blocked: tabs just won't survive a reload
    }
  }, [apiTabs, activeTabId]);

  // Save every change. `fromOtherWindow` skips writing back what another window just saved.
  const fromOtherWindow = useRef(false);
  const saveFailed = useRef(false);
  useEffect(() => {
    if (fromOtherWindow.current) {
      fromOtherWindow.current = false;
      return;
    }
    const saved = saveWorkspaceData(data);
    if (!saved && !saveFailed.current) {
      showToast('Browser storage is full. Export a backup in Settings, then delete old data.', 'error', 8000);
    }
    saveFailed.current = !saved;
  }, [data, showToast]);

  // Two open windows share one workspace: pick up what the other one saved
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      try {
        const next = migrateWorkspaceData(JSON.parse(e.newValue));
        fromOtherWindow.current = true;
        setData(next);
      } catch {
        // Ignore an unreadable write; this window still holds good data
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  useEffect(() => {
    if (getDamagedCopy()) {
      showToast('Your saved data could not be read. A copy is waiting in Settings.', 'error', 8000);
    }
  }, [showToast]);

  // Theme, following the system setting while "system" is selected
  useEffect(() => {
    const theme = data.settings.theme;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const resolved = theme === 'system' ? (media.matches ? 'dark' : 'light') : theme;
      document.documentElement.setAttribute('data-theme', resolved);
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [data.settings.theme]);

  useEffect(() => {
    document.documentElement.style.setProperty('--editor-font-size', `${data.settings.fontSize}px`);
  }, [data.settings.fontSize]);

  // Navigation lives in the URL hash, so reload, bookmarks and browser Back all work
  const route = useMemo(() => parseRoute(hash), [hash]);
  const activeView = route.view;
  const selectedToolId = route.view === 'tool' ? route.id : null;
  const selectedProjectId = route.view === 'project-detail' ? route.id : null;

  useEffect(() => {
    const handlePop = () => setHash(window.location.hash);
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  useEffect(() => {
    document.getElementById('main-content')?.scrollTo(0, 0);
  }, [hash]);

  const setActiveView = useCallback((view: ViewType, options?: { toolId?: string; projectId?: string }) => {
    const next = buildRoute(view, options?.toolId ?? options?.projectId);
    if (next === (window.location.hash || '#/')) return;
    window.history.pushState({ inApp: true }, '', next);
    setHash(next);
  }, []);

  /** Goes back inside the app; a page opened directly from a link goes to the dashboard instead. */
  const goBack = useCallback(() => {
    if (window.history.state?.inApp) window.history.back();
    else setActiveView('dashboard');
  }, [setActiveView]);

  // History tracking
  const recordHistory = useCallback(
    (type: 'tool' | 'snippet' | 'project', targetId: string, title: string, subtitle?: string) => {
      if (!data.settings.trackHistory) return;
      setData((prev) => {
        const filtered = prev.history.filter((h) => !(h.type === type && h.targetId === targetId));
        const newItem: HistoryItem = {
          id: `hist-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
          type,
          targetId,
          title,
          subtitle,
          timestamp: new Date().toISOString(),
        };
        return {
          ...prev,
          history: [newItem, ...filtered].slice(0, 50),
        };
      });
    },
    [data.settings.trackHistory]
  );

  const clearHistory = useCallback(() => {
    setData((prev) => ({ ...prev, history: [] }));
  }, []);

  // Tasks
  const addTask = useCallback((taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>): Task => {
    const now = new Date().toISOString();
    const newTask: Task = {
      ...taskData,
      id: `task-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: now,
      updatedAt: now,
    };
    setData((prev) => ({
      ...prev,
      tasks: [newTask, ...prev.tasks],
    }));
    return newTask;
  }, []);

  const updateTask = useCallback((id: string, updates: Partial<Task>) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id ? { ...t, ...updates, updatedAt: new Date().toISOString() } : t
      ),
    }));
  }, []);

  const deleteTask = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
  }, []);

  const toggleTaskStatus = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id !== id) return t;
        const nextStatus = t.status === 'done' ? 'todo' : 'done';
        return {
          ...t,
          status: nextStatus,
          updatedAt: new Date().toISOString(),
        };
      }),
    }));
  }, []);

  // Snippets
  const addSnippet = useCallback((snippetData: Omit<Snippet, 'id' | 'createdAt' | 'updatedAt'>): Snippet => {
    const now = new Date().toISOString();
    const newSnippet: Snippet = {
      ...snippetData,
      id: `snip-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: now,
      updatedAt: now,
    };
    setData((prev) => ({
      ...prev,
      snippets: [newSnippet, ...prev.snippets],
    }));
    recordHistory('snippet', newSnippet.id, newSnippet.title, newSnippet.language);
    return newSnippet;
  }, [recordHistory]);

  const updateSnippet = useCallback((id: string, updates: Partial<Snippet>) => {
    setData((prev) => ({
      ...prev,
      snippets: prev.snippets.map((s) =>
        s.id === id ? { ...s, ...updates, updatedAt: new Date().toISOString() } : s
      ),
    }));
  }, []);

  const deleteSnippet = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      snippets: prev.snippets.filter((s) => s.id !== id),
      favorites: prev.favorites.filter((f) => !(f.type === 'snippet' && f.targetId === id)),
      history: prev.history.filter((h) => !(h.type === 'snippet' && h.targetId === id)),
    }));
  }, []);

  const duplicateSnippet = useCallback((id: string) => {
    setData((prev) => {
      const orig = prev.snippets.find((s) => s.id === id);
      if (!orig) return prev;
      const now = new Date().toISOString();
      const duplicate: Snippet = {
        ...orig,
        id: `snip-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        title: `${orig.title} (Copy)`,
        isFavorite: false,
        createdAt: now,
        updatedAt: now,
      };
      return {
        ...prev,
        snippets: [duplicate, ...prev.snippets],
      };
    });
  }, []);

  const toggleFavoriteSnippet = useCallback((id: string) => {
    setData((prev) => {
      const snippet = prev.snippets.find((s) => s.id === id);
      if (!snippet) return prev;
      const willBeFav = !snippet.isFavorite;

      const updatedSnippets = prev.snippets.map((s) =>
        s.id === id ? { ...s, isFavorite: willBeFav, updatedAt: new Date().toISOString() } : s
      );

      let updatedFavorites = [...prev.favorites];
      if (willBeFav) {
        if (!updatedFavorites.some((f) => f.type === 'snippet' && f.targetId === id)) {
          updatedFavorites.push({
            id: `fav-snip-${id}`,
            type: 'snippet',
            targetId: id,
            title: snippet.title,
            subtitle: `${snippet.language} snippet`,
            addedAt: new Date().toISOString(),
          });
        }
      } else {
        updatedFavorites = updatedFavorites.filter(
          (f) => !(f.type === 'snippet' && f.targetId === id)
        );
      }

      return {
        ...prev,
        snippets: updatedSnippets,
        favorites: updatedFavorites,
      };
    });
  }, []);

  // Projects
  const addProject = useCallback((projectData: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>): Project => {
    const now = new Date().toISOString();
    const newProject: Project = {
      ...projectData,
      id: `proj-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: now,
      updatedAt: now,
    };
    setData((prev) => ({
      ...prev,
      projects: [newProject, ...prev.projects],
    }));
    recordHistory('project', newProject.id, newProject.name, `${newProject.status} project`);
    return newProject;
  }, [recordHistory]);

  const updateProject = useCallback((id: string, updates: Partial<Project>) => {
    setData((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p
      ),
    }));
  }, []);

  const deleteProject = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id),
      favorites: prev.favorites.filter((f) => !(f.type === 'project' && f.targetId === id)),
      history: prev.history.filter((h) => !(h.type === 'project' && h.targetId === id)),
      tasks: prev.tasks.map((t) => (t.projectId === id ? { ...t, projectId: undefined } : t)),
      snippets: prev.snippets.map((s) => (s.projectId === id ? { ...s, projectId: undefined } : s)),
    }));
  }, []);

  const toggleFavoriteProject = useCallback((id: string) => {
    setData((prev) => {
      const proj = prev.projects.find((p) => p.id === id);
      if (!proj) return prev;
      const willBeFav = !proj.isFavorite;

      const updatedProjects = prev.projects.map((p) =>
        p.id === id ? { ...p, isFavorite: willBeFav, updatedAt: new Date().toISOString() } : p
      );

      let updatedFavorites = [...prev.favorites];
      if (willBeFav) {
        if (!updatedFavorites.some((f) => f.type === 'project' && f.targetId === id)) {
          updatedFavorites.push({
            id: `fav-proj-${id}`,
            type: 'project',
            targetId: id,
            title: proj.name,
            subtitle: `${proj.status} project`,
            addedAt: new Date().toISOString(),
          });
        }
      } else {
        updatedFavorites = updatedFavorites.filter(
          (f) => !(f.type === 'project' && f.targetId === id)
        );
      }

      return {
        ...prev,
        projects: updatedProjects,
        favorites: updatedFavorites,
      };
    });
  }, []);

  // Scratchpad
  const updateScratchpad = useCallback((content: string, isPinned?: boolean) => {
    setScratchpadSaveStatus('saving');
    setData((prev) => {
      const updated = {
        content,
        isPinned: isPinned !== undefined ? isPinned : prev.scratchpad.isPinned,
        lastSaved: new Date().toISOString(),
      };
      return {
        ...prev,
        scratchpad: updated,
      };
    });
    setTimeout(() => {
      setScratchpadSaveStatus('saved');
    }, 300);
  }, []);

  const clearScratchpad = useCallback(() => {
    updateScratchpad('');
  }, [updateScratchpad]);

  // Tools Favorites
  const isToolFavorite = useCallback(
    (toolId: string) => {
      return data.favorites.some((f) => f.type === 'tool' && f.targetId === toolId);
    },
    [data.favorites]
  );

  const toggleFavoriteTool = useCallback((toolId: string, title: string, subtitle?: string) => {
    setData((prev) => {
      const exists = prev.favorites.some((f) => f.type === 'tool' && f.targetId === toolId);
      if (exists) {
        return {
          ...prev,
          favorites: prev.favorites.filter((f) => !(f.type === 'tool' && f.targetId === toolId)),
        };
      } else {
        const newFav: FavoriteItem = {
          id: `fav-tool-${toolId}`,
          type: 'tool',
          targetId: toolId,
          title,
          subtitle,
          addedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          favorites: [...prev.favorites, newFav],
        };
      }
    });
  }, []);

  const removeFavorite = useCallback((id: string) => {
    setData((prev) => {
      const item = prev.favorites.find((f) => f.id === id);
      if (!item) return prev;

      let updatedSnippets = prev.snippets;
      let updatedProjects = prev.projects;

      if (item.type === 'snippet') {
        updatedSnippets = prev.snippets.map((s) =>
          s.id === item.targetId ? { ...s, isFavorite: false } : s
        );
      } else if (item.type === 'project') {
        updatedProjects = prev.projects.map((p) =>
          p.id === item.targetId ? { ...p, isFavorite: false } : p
        );
      }

      return {
        ...prev,
        snippets: updatedSnippets,
        projects: updatedProjects,
        favorites: prev.favorites.filter((f) => f.id !== id),
      };
    });
  }, []);

  // Settings
  const updateSettings = useCallback((updates: Partial<UserSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...updates },
    }));
  }, []);

  const setWorkspaceData = useCallback((newData: WorkspaceData) => {
    setData(newData);
  }, []);

  const resetToDefaults = useCallback(() => {
    clearWorkspaceStorage();
    setData(INITIAL_WORKSPACE);
    const tab = createDefaultTab(INITIAL_WORKSPACE.apiRequests[0]);
    setApiTabs([tab]);
    setActiveTabId(tab.id);
  }, []);

  // API client & environments

  const activeEnvironment = useMemo(() => {
    return data.environments.find((e) => e.id === data.activeEnvironmentId);
  }, [data.environments, data.activeEnvironmentId]);

  const setActiveEnvironmentId = useCallback((id: string) => {
    setData((prev) => ({ ...prev, activeEnvironmentId: id }));
  }, []);

  const activeTab = useMemo(() => {
    return apiTabs.find((t) => t.id === activeTabId) || apiTabs[0];
  }, [apiTabs, activeTabId]);

  const openRequestInTab = useCallback((req: ApiRequest) => {
    setApiTabs((prev) => {
      const existing = prev.find((t) => t.requestId === req.id);
      if (existing) {
        setActiveTabId(existing.id);
        return prev;
      }
      const newTab = createDefaultTab(req);
      setActiveTabId(newTab.id);
      return [...prev, newTab];
    });
    setActiveView('api-client');
  }, [setActiveView]);

  const createNewTab = useCallback((initial?: Partial<ApiRequest>) => {
    const base = createDefaultTab();
    if (initial) {
      // Keep the new id: a history snapshot carries the id of the saved request it came from
      base.request = { ...base.request, ...initial, id: base.request.id };
      if (initial.name) base.title = initial.name;
    }
    setApiTabs((prev) => [...prev, base]);
    setActiveTabId(base.id);
  }, []);

  const closeTab = useCallback((tabId: string) => {
    setApiTabs((prev) => {
      if (prev.length <= 1) {
        // Keep at least one tab
        const fresh = createDefaultTab();
        setActiveTabId(fresh.id);
        return [fresh];
      }
      const filtered = prev.filter((t) => t.id !== tabId);
      if (activeTabId === tabId) {
        setActiveTabId(filtered[filtered.length - 1].id);
      }
      return filtered;
    });
  }, [activeTabId]);

  const updateTabRequest = useCallback((tabId: string, updates: Partial<ApiRequest>) => {
    setApiTabs((prev) =>
      prev.map((tab) => {
        if (tab.id !== tabId) return tab;
        const updatedReq = { ...tab.request, ...updates, updatedAt: new Date().toISOString() };
        return {
          ...tab,
          request: updatedReq,
          title: updates.name || tab.title,
          isDirty: true,
        };
      })
    );
  }, []);

  const updateTabResponse = useCallback((tabId: string, response: ApiResponse | null) => {
    setApiTabs((prev) =>
      prev.map((tab) => (tab.id === tabId ? { ...tab, response, isLoading: false } : tab))
    );
  }, []);

  const setTabLoading = useCallback((tabId: string, isLoading: boolean) => {
    setApiTabs((prev) =>
      prev.map((tab) => (tab.id === tabId ? { ...tab, isLoading } : tab))
    );
  }, []);

  // Collections & Requests
  const addCollection = useCallback(
    (colData: Omit<ApiCollection, 'id' | 'createdAt' | 'updatedAt' | 'order'>): ApiCollection => {
      const now = new Date().toISOString();
      const newCol: ApiCollection = {
        ...colData,
        id: `col-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        order: data.apiCollections.length,
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        apiCollections: [...prev.apiCollections, newCol],
      }));
      return newCol;
    },
    [data.apiCollections.length]
  );

  const updateCollection = useCallback((id: string, updates: Partial<ApiCollection>) => {
    setData((prev) => ({
      ...prev,
      apiCollections: prev.apiCollections.map((c) =>
        c.id === id ? { ...c, ...updates, updatedAt: new Date().toISOString() } : c
      ),
    }));
  }, []);

  const deleteCollection = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      apiCollections: prev.apiCollections.filter((c) => c.id !== id),
      apiRequests: prev.apiRequests.filter((r) => r.collectionId !== id),
    }));
    setApiTabs((prev) => prev.map((t) => (t.request.collectionId === id ? unlinkTab(t) : t)));
  }, []);

  const addApiRequest = useCallback(
    (reqData: Omit<ApiRequest, 'id' | 'createdAt' | 'updatedAt'>, tabId?: string): ApiRequest => {
      const now = new Date().toISOString();
      const newReq: ApiRequest = {
        ...reqData,
        id: `req-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        apiRequests: [...prev.apiRequests, newReq],
      }));
      if (tabId) {
        setApiTabs((prev) =>
          prev.map((t) =>
            t.id === tabId ? { ...t, requestId: newReq.id, request: newReq, title: newReq.name, isDirty: false } : t
          )
        );
      }
      return newReq;
    },
    []
  );

  const updateApiRequest = useCallback((id: string, updates: Partial<ApiRequest>) => {
    setData((prev) => ({
      ...prev,
      apiRequests: prev.apiRequests.map((r) =>
        r.id === id ? { ...r, ...updates, updatedAt: new Date().toISOString() } : r
      ),
    }));

    // If an open tab matches this requestId, sync it
    setApiTabs((prev) =>
      prev.map((t) =>
        t.requestId === id
          ? { ...t, request: { ...t.request, ...updates }, title: updates.name || t.title, isDirty: false }
          : t
      )
    );
  }, []);

  const deleteApiRequest = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      apiRequests: prev.apiRequests.filter((r) => r.id !== id),
    }));
    setApiTabs((prev) => prev.map((t) => (t.requestId === id ? unlinkTab(t) : t)));
  }, []);

  const duplicateApiRequest = useCallback(
    (id: string): ApiRequest | null => {
      const orig = data.apiRequests.find((r) => r.id === id);
      if (!orig) return null;
      const now = new Date().toISOString();
      const duplicate: ApiRequest = {
        ...orig,
        id: `req-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        name: `${orig.name} (Copy)`,
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        apiRequests: [...prev.apiRequests, duplicate],
      }));
      return duplicate;
    },
    [data.apiRequests]
  );

  // Environments
  const addEnvironment = useCallback(
    (envData: Omit<Environment, 'id' | 'createdAt' | 'updatedAt'>): Environment => {
      const now = new Date().toISOString();
      const newEnv: Environment = {
        ...envData,
        id: `env-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        environments: [...prev.environments, newEnv],
        activeEnvironmentId: prev.activeEnvironmentId || newEnv.id,
      }));
      return newEnv;
    },
    []
  );

  const updateEnvironment = useCallback((id: string, updates: Partial<Environment>) => {
    setData((prev) => ({
      ...prev,
      environments: prev.environments.map((e) =>
        e.id === id ? { ...e, ...updates, updatedAt: new Date().toISOString() } : e
      ),
    }));
  }, []);

  const deleteEnvironment = useCallback((id: string) => {
    setData((prev) => {
      const filtered = prev.environments.filter((e) => e.id !== id);
      const nextActiveId =
        prev.activeEnvironmentId === id ? filtered[0]?.id || '' : prev.activeEnvironmentId;
      return {
        ...prev,
        environments: filtered,
        activeEnvironmentId: nextActiveId,
      };
    });
  }, []);

  const duplicateEnvironment = useCallback(
    (id: string): Environment | null => {
      const orig = data.environments.find((e) => e.id === id);
      if (!orig) return null;
      const now = new Date().toISOString();
      const duplicate: Environment = {
        ...orig,
        id: `env-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        name: `${orig.name} (Copy)`,
        isDefault: false,
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        environments: [...prev.environments, duplicate],
      }));
      return duplicate;
    },
    [data.environments]
  );

  // API History
  const addApiHistoryItem = useCallback((item: ApiHistoryItem) => {
    setData((prev) => ({
      ...prev,
      apiHistory: [item, ...prev.apiHistory].slice(0, 100),
    }));
  }, []);

  const clearApiHistory = useCallback(() => {
    setData((prev) => ({ ...prev, apiHistory: [] }));
  }, []);

  const deleteApiHistoryItem = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      apiHistory: prev.apiHistory.filter((h) => h.id !== id),
    }));
  }, []);

  // Mock Endpoints & Logs
  const mockEndpoints = useMemo(() => data.mockEndpoints || [], [data.mockEndpoints]);
  const mockLogs = useMemo(() => data.mockLogs || [], [data.mockLogs]);

  const addMockEndpoint = useCallback((endpoint: Omit<MockEndpoint, 'id' | 'createdAt' | 'updatedAt'>): MockEndpoint => {
    const newEp: MockEndpoint = {
      ...endpoint,
      id: `mock-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setData((prev) => ({
      ...prev,
      mockEndpoints: [newEp, ...(prev.mockEndpoints || [])],
    }));
    return newEp;
  }, []);

  const updateMockEndpoint = useCallback((id: string, updates: Partial<MockEndpoint>) => {
    setData((prev) => ({
      ...prev,
      mockEndpoints: (prev.mockEndpoints || []).map((ep) =>
        ep.id === id ? { ...ep, ...updates, updatedAt: new Date().toISOString() } : ep
      ),
    }));
  }, []);

  const deleteMockEndpoint = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      mockEndpoints: (prev.mockEndpoints || []).filter((ep) => ep.id !== id),
    }));
  }, []);

  const duplicateMockEndpoint = useCallback((id: string): MockEndpoint | null => {
    const ep = mockEndpoints.find((e) => e.id === id);
    return ep ? addMockEndpoint({ ...ep, name: `${ep.name} (Copy)` }) : null;
  }, [mockEndpoints, addMockEndpoint]);

  const addMockLog = useCallback((log: MockRequestLog) => {
    setData((prev) => ({
      ...prev,
      mockLogs: [log, ...(prev.mockLogs || [])].slice(0, 100),
    }));
  }, []);

  const clearMockLogs = useCallback(() => {
    setData((prev) => ({
      ...prev,
      mockLogs: [],
    }));
  }, []);

  // GraphQL Explorer
  const graphqlQueries = useMemo(() => data.graphqlQueries || [], [data.graphqlQueries]);

  const addGraphQLRequest = useCallback((req: Omit<GraphQLRequest, 'id' | 'createdAt' | 'updatedAt'>): GraphQLRequest => {
    const newGql: GraphQLRequest = {
      ...req,
      id: `gql-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setData((prev) => ({
      ...prev,
      graphqlQueries: [newGql, ...(prev.graphqlQueries || [])],
    }));
    return newGql;
  }, []);

  const updateGraphQLRequest = useCallback((id: string, updates: Partial<GraphQLRequest>) => {
    setData((prev) => ({
      ...prev,
      graphqlQueries: (prev.graphqlQueries || []).map((g) =>
        g.id === id ? { ...g, ...updates, updatedAt: new Date().toISOString() } : g
      ),
    }));
  }, []);

  const deleteGraphQLRequest = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      graphqlQueries: (prev.graphqlQueries || []).filter((g) => g.id !== id),
    }));
  }, []);

  // WebSocket Client
  const webSocketConnections = useMemo(() => data.webSocketConnections || [], [data.webSocketConnections]);

  const addWebSocketConnection = useCallback((conn: Omit<WebSocketConnection, 'id' | 'createdAt' | 'updatedAt'>): WebSocketConnection => {
    const newWs: WebSocketConnection = {
      ...conn,
      id: `ws-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setData((prev) => ({
      ...prev,
      webSocketConnections: [newWs, ...(prev.webSocketConnections || [])],
    }));
    return newWs;
  }, []);

  const updateWebSocketConnection = useCallback((id: string, updates: Partial<WebSocketConnection>) => {
    setData((prev) => ({
      ...prev,
      webSocketConnections: (prev.webSocketConnections || []).map((w) =>
        w.id === id ? { ...w, ...updates, updatedAt: new Date().toISOString() } : w
      ),
    }));
  }, []);

  const deleteWebSocketConnection = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      webSocketConnections: (prev.webSocketConnections || []).filter((w) => w.id !== id),
    }));
  }, []);

  // Server-Sent Events (SSE) Client
  const sseConnections = useMemo(() => data.sseConnections || [], [data.sseConnections]);

  const addSseConnection = useCallback((conn: Omit<SseConnection, 'id' | 'createdAt' | 'updatedAt'>): SseConnection => {
    const newSse: SseConnection = {
      ...conn,
      id: `sse-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setData((prev) => ({
      ...prev,
      sseConnections: [newSse, ...(prev.sseConnections || [])],
    }));
    return newSse;
  }, []);

  const updateSseConnection = useCallback((id: string, updates: Partial<SseConnection>) => {
    setData((prev) => ({
      ...prev,
      sseConnections: (prev.sseConnections || []).map((s) =>
        s.id === id ? { ...s, ...updates, updatedAt: new Date().toISOString() } : s
      ),
    }));
  }, []);

  const deleteSseConnection = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      sseConnections: (prev.sseConnections || []).filter((s) => s.id !== id),
    }));
  }, []);

  // OpenAPI / Swagger Explorer
  const openApiDocuments = useMemo(() => data.openApiDocuments || [], [data.openApiDocuments]);

  const addOpenApiDocument = useCallback((doc: Omit<OpenApiDocumentRecord, 'id' | 'importedAt'>): OpenApiDocumentRecord => {
    const newDoc: OpenApiDocumentRecord = {
      ...doc,
      id: `openapi-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      importedAt: new Date().toISOString(),
    };
    setData((prev) => ({
      ...prev,
      openApiDocuments: [newDoc, ...(prev.openApiDocuments || [])],
    }));
    return newDoc;
  }, []);

  const deleteOpenApiDocument = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      openApiDocuments: (prev.openApiDocuments || []).filter((d) => d.id !== id),
    }));
  }, []);

  // Logs & .env files
  const logEntries = useMemo(() => data.logEntries || [], [data.logEntries]);
  const envFiles = useMemo(() => data.envFiles || [], [data.envFiles]);

  const addLogEntries = useCallback((entries: LogEntry[]) => {
    setData((prev) => ({
      ...prev,
      logEntries: trimLogsToRetention([...(prev.logEntries || []), ...entries], 1000),
    }));
  }, []);

  const clearLogs = useCallback(() => {
    setData((prev) => ({
      ...prev,
      logEntries: [],
    }));
  }, []);

  const saveEnvFile = useCallback((name: string, content: string) => {
    const parsed = parseEnvFile(content);
    setData((prev) => {
      const existing = (prev.envFiles || []).find((f) => f.name.toLowerCase() === name.toLowerCase());
      if (existing) {
        return {
          ...prev,
          envFiles: (prev.envFiles || []).map((f) =>
            f.id === existing.id ? { ...f, content, variables: parsed, updatedAt: new Date().toISOString() } : f
          ),
        };
      }
      const newFile: EnvFileRecord = {
        id: `env-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        content,
        variables: parsed,
        updatedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        envFiles: [...(prev.envFiles || []), newFile],
      };
    });
  }, []);

  const deleteEnvFile = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      envFiles: (prev.envFiles || []).filter((f) => f.id !== id),
    }));
  }, []);

  return (
    <WorkspaceContext.Provider
      value={{
        data,
        activeView,
        selectedToolId,
        selectedProjectId,
        isSidebarCollapsed,
        isCommandPaletteOpen,
        scratchpadSaveStatus,
        setActiveView,
        goBack,
        setIsSidebarCollapsed,
        setIsCommandPaletteOpen,
        addTask,
        updateTask,
        deleteTask,
        toggleTaskStatus,
        addSnippet,
        updateSnippet,
        deleteSnippet,
        duplicateSnippet,
        toggleFavoriteSnippet,
        addProject,
        updateProject,
        deleteProject,
        toggleFavoriteProject,
        updateScratchpad,
        clearScratchpad,
        isToolFavorite,
        toggleFavoriteTool,
        removeFavorite,
        recordHistory,
        clearHistory,
        updateSettings,
        setWorkspaceData,
        resetToDefaults,

        apiTabs,
        activeTabId,
        activeTab,
        activeEnvironment,
        setActiveEnvironmentId,
        setActiveTabId,
        openRequestInTab,
        createNewTab,
        closeTab,
        updateTabRequest,
        updateTabResponse,
        setTabLoading,

        addCollection,
        updateCollection,
        deleteCollection,
        addApiRequest,
        updateApiRequest,
        deleteApiRequest,
        duplicateApiRequest,

        addEnvironment,
        updateEnvironment,
        deleteEnvironment,
        duplicateEnvironment,

        addApiHistoryItem,
        clearApiHistory,
        deleteApiHistoryItem,

        mockEndpoints,
        mockLogs,
        addMockEndpoint,
        updateMockEndpoint,
        deleteMockEndpoint,
        duplicateMockEndpoint,
        addMockLog,
        clearMockLogs,

        graphqlQueries,
        addGraphQLRequest,
        updateGraphQLRequest,
        deleteGraphQLRequest,

        webSocketConnections,
        addWebSocketConnection,
        updateWebSocketConnection,
        deleteWebSocketConnection,

        sseConnections,
        addSseConnection,
        updateSseConnection,
        deleteSseConnection,

        openApiDocuments,
        addOpenApiDocument,
        deleteOpenApiDocument,

        logEntries,
        addLogEntries,
        clearLogs,

        envFiles,
        saveEnvFile,
        deleteEnvFile,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

