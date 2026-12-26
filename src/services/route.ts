import { VIEWS, type ViewType } from '../types';

export interface Route {
  view: ViewType;
  /** Tool id for the "tool" view, project id for "project-detail". */
  id: string | null;
}

/** Reads a location hash such as "#/tool/json-formatter". Anything unknown opens the dashboard. */
export function parseRoute(hash: string): Route {
  try {
    const [view, id] = hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
    if ((VIEWS as readonly string[]).includes(view)) return { view: view as ViewType, id: id || null };
  } catch {
    // Malformed percent-encoding
  }
  return { view: 'dashboard', id: null };
}

export function buildRoute(view: ViewType, id?: string | null): string {
  if (view === 'dashboard') return '#/';
  return `#/${view}${id ? `/${encodeURIComponent(id)}` : ''}`;
}
