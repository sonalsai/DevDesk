import type { LucideIcon } from 'lucide-react';
import {
  LayoutGrid,
  NotebookPen,
  SquareCheck,
  Folder,
  CodeXml,
  Send,
  Library,
  Layers,
  Share2,
  Radio,
  Server,
  BookOpen,
  Star,
  Clock,
  Settings,
  CircleHelp,
} from 'lucide-react';
import type { ViewType } from '../types';

export interface NavItem {
  view: ViewType;
  /** Translation key of the page name */
  label: string;
  icon: LucideIcon;
}

/** The sidebar, in order. */
export const MAIN_PAGES: NavItem[] = [
  { view: 'dashboard', label: 'nav.allTools', icon: LayoutGrid },
  { view: 'api-client', label: 'nav.apiClient', icon: Send },
  { view: 'tasks', label: 'nav.tasks', icon: SquareCheck },
  { view: 'projects', label: 'nav.projects', icon: Folder },
  { view: 'snippets', label: 'nav.snippets', icon: CodeXml },
  { view: 'scratchpad', label: 'nav.scratchpad', icon: NotebookPen },
];

/** The bottom of the sidebar. */
export const HELP_PAGES: NavItem[] = [
  { view: 'docs', label: 'nav.docs', icon: CircleHelp },
  { view: 'settings', label: 'nav.settings', icon: Settings },
];

/** The pages listed beside the API Client. */
export const API_PAGES: NavItem[] = [
  { view: 'api-client', label: 'nav.apiClient', icon: Send },
  { view: 'collections', label: 'nav.collections', icon: Library },
  { view: 'environments', label: 'nav.environments', icon: Layers },
  { view: 'graphql', label: 'nav.graphql', icon: Share2 },
  { view: 'realtime', label: 'nav.realtime', icon: Radio },
  { view: 'mock-server', label: 'nav.mockServer', icon: Server },
  { view: 'openapi-explorer', label: 'nav.openapi', icon: BookOpen },
];

/** Every page with a fixed name, for the search dialog. */
export const PAGES: NavItem[] = [
  ...MAIN_PAGES,
  ...API_PAGES.slice(1),
  { view: 'favorites', label: 'nav.favorites', icon: Star },
  { view: 'recent', label: 'nav.recent', icon: Clock },
  ...HELP_PAGES,
];
