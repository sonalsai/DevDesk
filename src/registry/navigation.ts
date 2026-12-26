import type { LucideIcon } from 'lucide-react';
import {
  Home,
  FileText,
  CheckSquare,
  FolderKanban,
  Code2,
  Send,
  Library,
  Layers,
  Share2,
  Radio,
  Server,
  BookOpen,
  Wrench,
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
export const NAV_SECTIONS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Workspace',
    items: [
      { view: 'dashboard', label: 'nav.home', icon: Home },
      { view: 'tasks', label: 'nav.tasks', icon: CheckSquare },
      { view: 'projects', label: 'nav.projects', icon: FolderKanban },
      { view: 'snippets', label: 'nav.snippets', icon: Code2 },
      { view: 'scratchpad', label: 'nav.scratchpad', icon: FileText },
    ],
  },
  {
    title: 'API',
    items: [
      { view: 'api-client', label: 'nav.apiClient', icon: Send },
      { view: 'collections', label: 'nav.collections', icon: Library },
      { view: 'environments', label: 'nav.environments', icon: Layers },
      { view: 'graphql', label: 'nav.graphql', icon: Share2 },
      { view: 'realtime', label: 'nav.realtime', icon: Radio },
      { view: 'mock-server', label: 'nav.mockServer', icon: Server },
      { view: 'openapi-explorer', label: 'nav.openapi', icon: BookOpen },
    ],
  },
  {
    title: 'Tools',
    items: [{ view: 'all-tools', label: 'nav.allTools', icon: Wrench }],
  },
];

/** Every page with a fixed name, including the ones that are not in the sidebar. */
export const PAGES: NavItem[] = [
  ...NAV_SECTIONS.flatMap((section) => section.items),
  { view: 'favorites', label: 'nav.favorites', icon: Star },
  { view: 'recent', label: 'nav.recent', icon: Clock },
  { view: 'settings', label: 'nav.settings', icon: Settings },
  { view: 'docs', label: 'nav.docs', icon: CircleHelp },
];
