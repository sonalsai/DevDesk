import React from 'react';
import { Moon, PanelLeftClose, PanelLeftOpen, Search, Sun, Terminal } from 'lucide-react';
import { useWorkspace, useTranslation } from '@/hooks';
import { API_PAGES, HELP_PAGES, MAIN_PAGES, type NavItem } from '../../registry/navigation';
import type { ViewType } from '../../types';

/** Pages without their own menu entry highlight the entry they belong to. */
const PARENT_VIEW: Partial<Record<ViewType, ViewType>> = {
  'project-detail': 'projects',
  tool: 'dashboard',
  'all-tools': 'dashboard',
  favorites: 'dashboard',
  recent: 'dashboard',
  ...Object.fromEntries(API_PAGES.map((page) => [page.view, 'api-client'])),
};

interface SidebarProps {
  /** Phones only: shown over the page */
  isOpen: boolean;
  onNavigate: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onNavigate }) => {
  const {
    activeView,
    setActiveView,
    isSidebarCollapsed,
    setIsSidebarCollapsed,
    setIsCommandPaletteOpen,
    updateSettings,
    data,
  } = useWorkspace();
  const { t } = useTranslation();

  const { theme } = data.settings;
  const isDark =
    theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const themeLabel = isDark ? 'Light mode' : 'Dark mode';
  const toggleLabel = isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar';

  const openTasks = data.tasks.filter((task) => task.status !== 'done').length;
  const current = PARENT_VIEW[activeView] ?? activeView;
  const go = (view: ViewType) => {
    setActiveView(view);
    onNavigate();
  };

  const renderItem = ({ view, label, icon: Icon }: NavItem) => (
    <button
      key={view}
      className={`sidebar-nav-item ${current === view ? 'active' : ''}`}
      aria-current={current === view ? 'page' : undefined}
      onClick={() => go(view)}
      title={t(label)}
      aria-label={t(label)}
    >
      <Icon size={18} />
      <span className="nav-item-label">{t(label)}</span>
      {view === 'tasks' && openTasks > 0 && <span className="nav-item-badge">{openTasks}</span>}
    </button>
  );

  return (
    <aside className={`app-sidebar ${isOpen ? 'open' : isSidebarCollapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-brand">
        <button className="brand-toggle-btn" onClick={() => go('dashboard')} aria-label={`DevDesk, ${t('nav.home')}`}>
          <span className="brand-logo">
            <Terminal size={17} />
          </span>
          <span className="brand-name">DevDesk</span>
        </button>
        <button
          className="btn-icon"
          onClick={() => {
            onNavigate();
            setIsCommandPaletteOpen(true);
          }}
          title={t('topbar.searchPlaceholder')}
          aria-label={t('topbar.searchPlaceholder')}
        >
          <Search size={17} />
        </button>
        <button
          className="btn-icon sidebar-collapse-btn"
          onClick={() => setIsSidebarCollapsed((prev) => !prev)}
          title={toggleLabel}
          aria-label={toggleLabel}
        >
          {isSidebarCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
        </button>
      </div>

      <nav className="sidebar-nav" aria-label="Main menu">
        {MAIN_PAGES.map(renderItem)}
      </nav>

      <div className="sidebar-nav">
        <button
          className="sidebar-nav-item theme-toggle"
          onClick={() => updateSettings({ theme: isDark ? 'light' : 'dark' })}
          title={themeLabel}
          aria-label={themeLabel}
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
          <span className="nav-item-label">{themeLabel}</span>
        </button>
        {HELP_PAGES.map(renderItem)}
      </div>
    </aside>
  );
};
