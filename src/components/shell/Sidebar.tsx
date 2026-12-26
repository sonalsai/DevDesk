import React from 'react';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useWorkspace, useTranslation } from '@/hooks';
import { NAV_SECTIONS } from '../../registry/navigation';
import type { ViewType } from '../../types';

/** Pages without their own menu entry highlight the entry they belong to. */
const PARENT_VIEW: Partial<Record<ViewType, ViewType>> = {
  'project-detail': 'projects',
  tool: 'all-tools',
  favorites: 'all-tools',
};

export const Sidebar: React.FC = () => {
  const { activeView, setActiveView, isSidebarCollapsed, setIsSidebarCollapsed, data } = useWorkspace();
  const { t } = useTranslation();

  const openTasks = data.tasks.filter((task) => task.status !== 'done').length;
  const current = PARENT_VIEW[activeView] ?? activeView;
  const toggleLabel = isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar';

  return (
    <aside className={`app-sidebar ${isSidebarCollapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-brand">
        <button className="brand-toggle-btn" onClick={() => setActiveView('dashboard')} aria-label="DevDesk home">
          <span className="brand-logo-icon">D</span>
          <span className="brand-name">DevDesk</span>
        </button>
        <button
          className="btn-icon sidebar-collapse-btn"
          onClick={() => setIsSidebarCollapsed((prev) => !prev)}
          title={toggleLabel}
          aria-label={toggleLabel}
        >
          {isSidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
        </button>
      </div>

      <nav className="sidebar-content" aria-label="Main menu">
        {NAV_SECTIONS.map((section) => (
          <div key={section.title} className="sidebar-section">
            <div className="sidebar-section-title">{section.title}</div>
            {section.items.map(({ view, label, icon: Icon }) => (
              <button
                key={view}
                className={`sidebar-nav-item ${current === view ? 'active' : ''}`}
                aria-current={current === view ? 'page' : undefined}
                onClick={() => setActiveView(view)}
                title={t(label)}
                aria-label={t(label)}
              >
                <span className="nav-item-left">
                  <Icon size={16} />
                  <span className="nav-item-label">{t(label)}</span>
                </span>
                {view === 'tasks' && openTasks > 0 && <span className="nav-item-badge">{openTasks}</span>}
              </button>
            ))}
          </div>
        ))}
      </nav>
    </aside>
  );
};
