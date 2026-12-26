import type { SupportedLocale } from '../services/i18n/translations';

export type ThemeMode = 'dark' | 'light' | 'system';

export interface UserSettings {
  theme: ThemeMode;
  fontSize: number;
  tabSize: number;
  wordWrap: boolean;
  lineNumbers: boolean;
  confirmDestructive: boolean;
  trackHistory: boolean;
  locale?: SupportedLocale;
}

export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string; // YYYY-MM-DD
  projectId?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Snippet {
  id: string;
  title: string;
  description?: string;
  code: string;
  language: string;
  tags: string[];
  projectId?: string;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectLink {
  id: string;
  label: string;
  url: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'planning' | 'completed' | 'archived';
  isFavorite: boolean;
  color: string;
  links: ProjectLink[];
  notes?: string;
  logSource?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ScratchpadData {
  content: string;
  isPinned: boolean;
  lastSaved: string;
}

export type HistoryItemType = 'tool' | 'snippet' | 'project';

export interface HistoryItem {
  id: string;
  type: HistoryItemType;
  targetId: string;
  title: string;
  subtitle?: string;
  timestamp: string; // ISO string
}

export interface FavoriteItem {
  id: string;
  type: 'tool' | 'snippet' | 'project';
  targetId: string;
  title: string;
  subtitle?: string;
  addedAt: string;
}

export * from './api';
export * from './logs';
export * from './config';

export const VIEWS = [
  'dashboard',
  'docs',
  'scratchpad',
  'tasks',
  'projects',
  'project-detail',
  'snippets',
  'all-tools',
  'tool',
  'favorites',
  'recent',
  'settings',
  'api-client',
  'collections',
  'environments',
  'graphql',
  'realtime',
  'mock-server',
  'openapi-explorer',
] as const;

export type ViewType = (typeof VIEWS)[number];

import type {
  ApiCollection,
  ApiRequest,
  ApiHistoryItem,
  Environment,
  GraphQLRequest,
  WebSocketConnection,
  SseConnection,
  MockEndpoint,
  MockRequestLog,
  OpenApiDocumentRecord,
} from './api';
import type { LogEntry } from './logs';
import type { EnvFileRecord } from './config';

export interface WorkspaceData {
  tasks: Task[];
  snippets: Snippet[];
  projects: Project[];
  scratchpad: ScratchpadData;
  favorites: FavoriteItem[];
  history: HistoryItem[];
  settings: UserSettings;
  version: number;

  apiCollections: ApiCollection[];
  apiRequests: ApiRequest[];
  apiHistory: ApiHistoryItem[];
  environments: Environment[];
  activeEnvironmentId?: string;

  graphqlQueries?: GraphQLRequest[];
  webSocketConnections?: WebSocketConnection[];
  sseConnections?: SseConnection[];
  mockEndpoints?: MockEndpoint[];
  mockLogs?: MockRequestLog[];
  openApiDocuments?: OpenApiDocumentRecord[];

  logEntries?: LogEntry[];
  envFiles?: EnvFileRecord[];
}
