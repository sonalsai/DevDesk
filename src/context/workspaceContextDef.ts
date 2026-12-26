import { createContext } from 'react';
import type {
  WorkspaceData,
  UserSettings,
  Task,
  Snippet,
  Project,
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
  LogEntry,
  EnvFileRecord,
} from '../types';

export interface WorkspaceContextType {
  data: WorkspaceData;
  activeView: ViewType;
  selectedToolId: string | null;
  selectedProjectId: string | null;
  isSidebarCollapsed: boolean;
  isCommandPaletteOpen: boolean;
  scratchpadSaveStatus: 'saved' | 'saving' | 'idle';
  setActiveView: (view: ViewType, options?: { toolId?: string; projectId?: string }) => void;
  goBack: () => void;
  setIsSidebarCollapsed: (val: boolean | ((prev: boolean) => boolean)) => void;
  setIsCommandPaletteOpen: (open: boolean) => void;

  // Tasks
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => Task;
  updateTask: (id: string, updates: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  toggleTaskStatus: (id: string) => void;

  // Snippets
  addSnippet: (snippet: Omit<Snippet, 'id' | 'createdAt' | 'updatedAt'>) => Snippet;
  updateSnippet: (id: string, updates: Partial<Snippet>) => void;
  deleteSnippet: (id: string) => void;
  duplicateSnippet: (id: string) => void;
  toggleFavoriteSnippet: (id: string) => void;

  // Projects
  addProject: (project: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) => Project;
  updateProject: (id: string, updates: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  toggleFavoriteProject: (id: string) => void;

  // Scratchpad
  updateScratchpad: (content: string, isPinned?: boolean) => void;
  clearScratchpad: () => void;

  // Tools & Favorites
  isToolFavorite: (toolId: string) => boolean;
  toggleFavoriteTool: (toolId: string, title: string, subtitle?: string) => void;
  removeFavorite: (id: string) => void;

  // History
  recordHistory: (type: 'tool' | 'snippet' | 'project', targetId: string, title: string, subtitle?: string) => void;
  clearHistory: () => void;

  // Settings & Storage
  updateSettings: (updates: Partial<UserSettings>) => void;
  setWorkspaceData: (newData: WorkspaceData) => void;
  resetToDefaults: () => void;

  // API Client & Tabs
  apiTabs: ApiTab[];
  activeTabId: string;
  activeTab: ApiTab | undefined;
  activeEnvironment: Environment | undefined;
  setActiveEnvironmentId: (id: string) => void;
  setActiveTabId: (tabId: string) => void;
  openRequestInTab: (request: ApiRequest) => void;
  createNewTab: (initial?: Partial<ApiRequest>) => void;
  closeTab: (tabId: string) => void;
  updateTabRequest: (tabId: string, updates: Partial<ApiRequest>) => void;
  updateTabResponse: (tabId: string, response: ApiResponse | null) => void;
  setTabLoading: (tabId: string, isLoading: boolean) => void;

  // Collections & Requests
  addCollection: (col: Omit<ApiCollection, 'id' | 'createdAt' | 'updatedAt' | 'order'>) => ApiCollection;
  updateCollection: (id: string, updates: Partial<ApiCollection>) => void;
  deleteCollection: (id: string) => void;
  /** Pass a tabId to link that open tab to the saved request. */
  addApiRequest: (req: Omit<ApiRequest, 'id' | 'createdAt' | 'updatedAt'>, tabId?: string) => ApiRequest;
  updateApiRequest: (id: string, updates: Partial<ApiRequest>) => void;
  deleteApiRequest: (id: string) => void;
  duplicateApiRequest: (id: string) => ApiRequest | null;

  // Environments
  addEnvironment: (env: Omit<Environment, 'id' | 'createdAt' | 'updatedAt'>) => Environment;
  updateEnvironment: (id: string, updates: Partial<Environment>) => void;
  deleteEnvironment: (id: string) => void;
  duplicateEnvironment: (id: string) => Environment | null;

  // API History
  addApiHistoryItem: (item: ApiHistoryItem) => void;
  clearApiHistory: () => void;
  deleteApiHistoryItem: (id: string) => void;

  // Mock Server
  mockEndpoints: MockEndpoint[];
  mockLogs: MockRequestLog[];
  addMockEndpoint: (endpoint: Omit<MockEndpoint, 'id' | 'createdAt' | 'updatedAt'>) => MockEndpoint;
  updateMockEndpoint: (id: string, updates: Partial<MockEndpoint>) => void;
  deleteMockEndpoint: (id: string) => void;
  duplicateMockEndpoint: (id: string) => MockEndpoint | null;
  addMockLog: (log: MockRequestLog) => void;
  clearMockLogs: () => void;

  // GraphQL Explorer
  graphqlQueries: GraphQLRequest[];
  addGraphQLRequest: (req: Omit<GraphQLRequest, 'id' | 'createdAt' | 'updatedAt'>) => GraphQLRequest;
  updateGraphQLRequest: (id: string, updates: Partial<GraphQLRequest>) => void;
  deleteGraphQLRequest: (id: string) => void;

  // WebSocket Client
  webSocketConnections: WebSocketConnection[];
  addWebSocketConnection: (conn: Omit<WebSocketConnection, 'id' | 'createdAt' | 'updatedAt'>) => WebSocketConnection;
  updateWebSocketConnection: (id: string, updates: Partial<WebSocketConnection>) => void;
  deleteWebSocketConnection: (id: string) => void;

  // Server-Sent Events (SSE) Client
  sseConnections: SseConnection[];
  addSseConnection: (conn: Omit<SseConnection, 'id' | 'createdAt' | 'updatedAt'>) => SseConnection;
  updateSseConnection: (id: string, updates: Partial<SseConnection>) => void;
  deleteSseConnection: (id: string) => void;

  // OpenAPI / Swagger Explorer
  openApiDocuments: OpenApiDocumentRecord[];
  addOpenApiDocument: (doc: Omit<OpenApiDocumentRecord, 'id' | 'importedAt'>) => OpenApiDocumentRecord;
  deleteOpenApiDocument: (id: string) => void;

  // Logs & .env files
  logEntries: LogEntry[];
  addLogEntries: (entries: LogEntry[]) => void;
  clearLogs: () => void;

  envFiles: EnvFileRecord[];
  saveEnvFile: (name: string, content: string) => void;
  deleteEnvFile: (id: string) => void;
}

export const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);
