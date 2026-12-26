import type {
  WorkspaceData,
  UserSettings,
  ScratchpadData,
  ApiCollection,
  ApiRequest,
  Environment,
  MockEndpoint,
  GraphQLRequest,
  WebSocketConnection,
  SseConnection,
} from '../types';
import { INITIAL_DEMO_LOGS } from './logs/logService';
import { INITIAL_DEMO_ENV_FILES } from './config/envFileService';
import { redactWorkspace } from './redact';
import { saveSnapshot, clearSnapshots } from './snapshots';

const WORKSPACE_VERSION = 6;
export const STORAGE_KEY = 'devdesk_workspace_v3';
export const TABS_KEY = 'devdesk_api_tabs';
const DAMAGED_KEY = 'devdesk_workspace_damaged';

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'light',
  fontSize: 13,
  tabSize: 2,
  wordWrap: false,
  lineNumbers: true,
  confirmDestructive: true,
  trackHistory: true,
  locale: 'en',
};

const EMPTY_SCRATCHPAD: ScratchpadData = {
  content: '',
  isPinned: false,
  lastSaved: new Date().toISOString(),
};

// Default Environments
export const DEFAULT_ENVIRONMENTS: Environment[] = [
  {
    id: 'env-dev',
    name: 'Development',
    description: 'Local development environment with mock endpoints',
    isDefault: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    variables: [
      {
        id: 'var-1',
        key: 'base_url',
        value: 'https://jsonplaceholder.typicode.com',
        isSecret: false,
        enabled: true,
      },
      {
        id: 'var-2',
        key: 'api_key',
        value: 'demo-dev-key',
        isSecret: true,
        enabled: true,
      },
      {
        id: 'var-3',
        key: 'version',
        value: 'v1',
        isSecret: false,
        enabled: true,
      },
    ],
  },
  {
    id: 'env-staging',
    name: 'Staging',
    description: 'Pre-production staging cluster',
    isDefault: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    variables: [
      {
        id: 'var-4',
        key: 'base_url',
        value: 'https://httpbin.org',
        isSecret: false,
        enabled: true,
      },
      {
        id: 'var-5',
        key: 'api_key',
        value: 'demo-staging-key',
        isSecret: true,
        enabled: true,
      },
      {
        id: 'var-6',
        key: 'version',
        value: 'v1',
        isSecret: false,
        enabled: true,
      },
    ],
  },
];

// Default Collections
export const DEFAULT_COLLECTIONS: ApiCollection[] = [
  {
    id: 'col-jsonplaceholder',
    name: 'JSONPlaceholder API',
    description: 'Fake online REST API for testing and prototyping',
    order: 0,
    isFavorite: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'col-httpbin',
    name: 'HTTPBin Diagnostics',
    description: 'HTTP request & response service for debugging methods and headers',
    order: 1,
    isFavorite: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

// Default API Requests
export const DEFAULT_API_REQUESTS: ApiRequest[] = [
  {
    id: 'req-get-posts',
    collectionId: 'col-jsonplaceholder',
    name: 'Get All Posts',
    description: 'Retrieve a list of public demo posts',
    method: 'GET',
    url: '{{base_url}}/posts',
    params: [
      { id: 'p-1', key: '_limit', value: '5', enabled: true },
      { id: 'p-2', key: '_page', value: '1', enabled: true },
    ],
    headers: [
      { id: 'h-1', key: 'Accept', value: 'application/json', enabled: true },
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
  },
  {
    id: 'req-create-post',
    collectionId: 'col-jsonplaceholder',
    name: 'Create New Post',
    description: 'POST sample JSON record to public demo endpoint',
    method: 'POST',
    url: '{{base_url}}/posts',
    params: [],
    headers: [
      { id: 'h-2', key: 'Content-Type', value: 'application/json; charset=UTF-8', enabled: true },
    ],
    body: {
      type: 'json',
      rawText: '',
      jsonContent: JSON.stringify(
        {
          title: 'Hello from DevDesk',
          body: 'A sample request body.',
          userId: 1,
        },
        null,
        2
      ),
      formParams: [],
      multipartParams: [],
    },
    auth: {
      type: 'bearer',
      bearerToken: '{{api_key}}',
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'req-httpbin-headers',
    collectionId: 'col-httpbin',
    name: 'Inspect Request Headers',
    description: 'Echoes back all HTTP headers sent by the client',
    method: 'GET',
    url: 'https://httpbin.org/headers',
    params: [],
    headers: [
      { id: 'h-3', key: 'X-DevDesk-Client', value: 'demo', enabled: true },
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
  },
];

// Default Mock Endpoints
export const DEFAULT_MOCK_ENDPOINTS: MockEndpoint[] = [
  {
    id: 'mock-users',
    name: 'Get All Users',
    method: 'GET',
    path: '/api/v1/users',
    description: 'Simulates listing active user profiles',
    enabled: true,
    scenarios: [
      {
        id: 'sc-users-200',
        name: '200 OK (3 Users)',
        status: 200,
        statusText: 'OK',
        headers: [{ id: 'mh-1', key: 'Content-Type', value: 'application/json', enabled: true }],
        contentType: 'application/json',
        body: JSON.stringify(
          [
            { id: 'usr_1', name: 'Alex Rivera', role: 'Staff Engineer', status: 'active' },
            { id: 'usr_2', name: 'Sam Chen', role: 'Product Architect', status: 'active' },
            { id: 'usr_3', name: 'Jordan Taylor', role: 'DevOps Lead', status: 'away' },
          ],
          null,
          2
        ),
        delayMs: 60,
        isDefault: true,
      },
      {
        id: 'sc-users-500',
        name: '500 Server Error',
        status: 500,
        statusText: 'Internal Server Error',
        headers: [{ id: 'mh-2', key: 'Content-Type', value: 'application/json', enabled: true }],
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Database connection pool exhausted', code: 'DB_OVERLOAD' }, null, 2),
        delayMs: 200,
        isDefault: false,
      },
    ],
    activeScenarioId: 'sc-users-200',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'mock-user-detail',
    name: 'Get User By ID',
    method: 'GET',
    path: '/api/v1/users/:id',
    description: 'Dynamic route parameter matching user detail',
    enabled: true,
    scenarios: [
      {
        id: 'sc-user-detail-200',
        name: '200 Found User',
        status: 200,
        statusText: 'OK',
        headers: [{ id: 'mh-3', key: 'Content-Type', value: 'application/json', enabled: true }],
        contentType: 'application/json',
        body: JSON.stringify(
          {
            id: 'usr_1',
            name: 'Alex Rivera',
            email: 'alex@devdesk.local',
            tier: 'enterprise',
            created_at: '2026-01-15T08:00:00Z',
          },
          null,
          2
        ),
        delayMs: 50,
        isDefault: true,
      },
      {
        id: 'sc-user-detail-404',
        name: '404 Not Found',
        status: 404,
        statusText: 'Not Found',
        headers: [{ id: 'mh-4', key: 'Content-Type', value: 'application/json', enabled: true }],
        contentType: 'application/json',
        body: JSON.stringify({ error: 'User does not exist in workspace', code: 'USER_NOT_FOUND' }, null, 2),
        delayMs: 40,
        isDefault: false,
      },
    ],
    activeScenarioId: 'sc-user-detail-200',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

// Default GraphQL Requests
export const DEFAULT_GRAPHQL_REQUESTS: GraphQLRequest[] = [
  {
    id: 'gql-countries-demo',
    name: 'Countries & Continents',
    endpoint: 'https://countries.trevorblades.com/graphql',
    query: `query GetCountries($filter: CountryFilterInput) {
  countries(filter: $filter) {
    code
    name
    capital
    currency
    emoji
  }
}`,
    variables: JSON.stringify(
      {
        filter: {
          code: { in: ['US', 'GB', 'DE', 'JP', 'FR'] },
        },
      },
      null,
      2
    ),
    headers: [{ id: 'gh-1', key: 'Content-Type', value: 'application/json', enabled: true }],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

// Default WebSocket Connections
export const DEFAULT_WEBSOCKET_CONNECTIONS: WebSocketConnection[] = [
  {
    id: 'ws-echo-demo',
    name: 'WebSocket Echo Server',
    url: 'wss://echo.websocket.org',
    protocols: [],
    headers: [],
    messages: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

// Default SSE Connections
export const DEFAULT_SSE_CONNECTIONS: SseConnection[] = [
  {
    id: 'sse-wikimedia',
    name: 'Wikipedia new pages',
    url: 'https://stream.wikimedia.org/v2/stream/page-create',
    headers: [],
    events: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export const INITIAL_WORKSPACE: WorkspaceData = {
  tasks: [],
  snippets: [],
  projects: [],
  scratchpad: EMPTY_SCRATCHPAD,
  favorites: [],
  history: [],
  settings: DEFAULT_SETTINGS,
  version: WORKSPACE_VERSION,

  apiCollections: DEFAULT_COLLECTIONS,
  apiRequests: DEFAULT_API_REQUESTS,
  apiHistory: [],
  environments: DEFAULT_ENVIRONMENTS,
  activeEnvironmentId: 'env-dev',

  graphqlQueries: DEFAULT_GRAPHQL_REQUESTS,
  webSocketConnections: DEFAULT_WEBSOCKET_CONNECTIONS,
  sseConnections: DEFAULT_SSE_CONNECTIONS,
  mockEndpoints: DEFAULT_MOCK_ENDPOINTS,
  mockLogs: [],
  openApiDocuments: [],

  logEntries: INITIAL_DEMO_LOGS,
  envFiles: INITIAL_DEMO_ENV_FILES,
};

/** Keeps a saved list even when it is empty, so deleted demo data stays deleted. */
function list<T>(value: unknown, fallback: T[]): T[] {
  return Array.isArray(value) ? value.filter((v) => v && typeof v === 'object') : fallback;
}

const MERGED_TOOLS: Record<string, { targetId: string; title: string }> = {
  'json-minifier': { targetId: 'json-formatter', title: 'JSON Formatter' },
  'json-yaml': { targetId: 'yaml-toolkit', title: 'YAML Toolkit' },
};

/** Points favorites and history at the tool that replaced a merged one. */
function remapTools<T extends { type: string; targetId: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items
    .map((item) => (item.type === 'tool' ? { ...item, ...MERGED_TOOLS[item.targetId] } : item))
    .filter((item) => {
      const key = `${item.type}:${item.targetId}`;
      return !seen.has(key) && seen.add(key);
    });
}

export function migrateWorkspaceData(parsed: any): WorkspaceData {
  const d = INITIAL_WORKSPACE;
  if (!parsed || typeof parsed !== 'object') return d;

  return {
    tasks: list(parsed.tasks, d.tasks),
    snippets: list(parsed.snippets, d.snippets),
    projects: list(parsed.projects, d.projects),
    scratchpad: typeof parsed.scratchpad?.content === 'string' ? parsed.scratchpad : d.scratchpad,
    favorites: remapTools(list(parsed.favorites, d.favorites)),
    history: remapTools(list(parsed.history, d.history)),
    settings: {
      ...DEFAULT_SETTINGS,
      ...parsed.settings,
      // Word wrap did nothing before version 6, so an older saved value is not a choice
      ...(parsed.version >= WORKSPACE_VERSION ? {} : { wordWrap: DEFAULT_SETTINGS.wordWrap }),
    },
    version: WORKSPACE_VERSION,

    apiCollections: list(parsed.apiCollections, d.apiCollections),
    apiRequests: list(parsed.apiRequests, d.apiRequests),
    apiHistory: list(parsed.apiHistory, d.apiHistory),
    environments: list(parsed.environments, d.environments),
    // An empty string is a real choice: "No Environment"
    activeEnvironmentId: parsed.activeEnvironmentId ?? d.activeEnvironmentId,

    graphqlQueries: list(parsed.graphqlQueries, d.graphqlQueries!),
    webSocketConnections: list(parsed.webSocketConnections, d.webSocketConnections!),
    sseConnections: list(parsed.sseConnections, d.sseConnections!),
    mockEndpoints: list(parsed.mockEndpoints, d.mockEndpoints!),
    mockLogs: list(parsed.mockLogs, d.mockLogs!),
    openApiDocuments: list(parsed.openApiDocuments, d.openApiDocuments!),

    logEntries: list(parsed.logEntries, d.logEntries!),
    envFiles: list(parsed.envFiles, d.envFiles!),
  };
}

export function loadWorkspaceData(): WorkspaceData {
  let raw: string | null = null;
  try {
    raw =
      localStorage.getItem(STORAGE_KEY) ??
      localStorage.getItem('devdesk_workspace_v2') ??
      localStorage.getItem('devdesk_workspace_v1');
    if (!raw) return INITIAL_WORKSPACE;

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Saved workspace is not an object');
    }
    if (!(parsed.version >= WORKSPACE_VERSION)) {
      // Version 6 removed the SSH, Git and Webhook screens; keep what they had stored.
      void saveSnapshot('Before the version 6 update', parsed, 'snap-before-v6');
    }
    return migrateWorkspaceData(parsed);
  } catch (err) {
    console.error('Could not read the saved DevDesk workspace:', err);
    if (raw) keepDamagedCopy(raw);
    return INITIAL_WORKSPACE;
  }
}

/** The next save overwrites the workspace, so put unreadable data aside first. */
function keepDamagedCopy(raw: string): void {
  try {
    localStorage.setItem(DAMAGED_KEY, raw);
  } catch {
    void saveSnapshot('Unreadable saved data', raw, 'snap-damaged');
  }
}

export function getDamagedCopy(): string | null {
  try {
    return localStorage.getItem(DAMAGED_KEY);
  } catch {
    return null; // Storage blocked by the browser
  }
}

export const removeDamagedCopy = (): void => localStorage.removeItem(DAMAGED_KEY);

/** Returns false when the browser refused to store the workspace. */
export function saveWorkspaceData(data: WorkspaceData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    try {
      // Out of space: keep only the newest request history.
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...data, apiHistory: data.apiHistory.slice(0, 25) }));
      return true;
    } catch {
      void saveSnapshot('Browser storage was full', data, 'snap-storage-full');
      return false;
    }
  }
}

/** Browsers allow about 5 million characters of localStorage per site. */
export function getStorageUsage(data: WorkspaceData): { usedBytes: number; quotaBytes: number; percentage: number } {
  const quotaBytes = 5 * 1024 * 1024;
  const usedBytes = JSON.stringify(data).length;
  return { usedBytes, quotaBytes, percentage: Math.min(100, Math.round((usedBytes / quotaBytes) * 1000) / 10) };
}

export function exportWorkspaceJSON(data: WorkspaceData, includeSecrets = false): string {
  return JSON.stringify(includeSecrets ? data : redactWorkspace(data), null, 2);
}

export function parseImportedWorkspace(jsonStr: string): WorkspaceData {
  let parsed = JSON.parse(jsonStr);
  // Older "verified" exports wrap the workspace in an envelope
  if (parsed?.format === 'devdesk-workspace') parsed = parsed.payload;

  const isBackup =
    parsed && typeof parsed === 'object' && Array.isArray(parsed.tasks) && Array.isArray(parsed.snippets);
  if (!isBackup) throw new Error('This file is not a DevDesk backup.');

  return migrateWorkspaceData(parsed);
}

export function clearWorkspaceStorage(): void {
  for (const key of [STORAGE_KEY, 'devdesk_workspace_v2', 'devdesk_workspace_v1', DAMAGED_KEY]) {
    localStorage.removeItem(key);
  }
  sessionStorage.removeItem(TABS_KEY);
  void clearSnapshots();
}
