import React from 'react';
import { Search, Moon, Sun, ArrowLeft, Settings, CircleHelp } from 'lucide-react';
import { useWorkspace, useTranslation } from '@/hooks';
import { getToolById } from '../../registry/toolsRegistry';
import { PAGES } from '../../registry/navigation';

const modKey = /mac/i.test(navigator.userAgent) ? '⌘' : 'Ctrl';

export const TopBar: React.FC = () => {
  const {
    activeView,
    selectedToolId,
    selectedProjectId,
    data,
    updateSettings,
    setIsCommandPaletteOpen,
    setActiveView,
    goBack,
  } = useWorkspace();
  const { t } = useTranslation();

  const page = PAGES.find((p) => p.view === activeView);
  let title = page ? t(page.label) : 'DevDesk';
  if (activeView === 'tool') title = getToolById(selectedToolId ?? '')?.name ?? t('nav.allTools');
  if (activeView === 'project-detail') {
    title = data.projects.find((p) => p.id === selectedProjectId)?.name ?? t('nav.projects');
  }

  const { theme } = data.settings;
  const isDark =
    theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  const toggleTheme = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    document.documentElement.style.setProperty('--vt-x', `${rect.left + rect.width / 2}px`);
    document.documentElement.style.setProperty('--vt-y', `${rect.top + rect.height / 2}px`);
    updateSettings({ theme: isDark ? 'light' : 'dark' });
  };

  return (
    <header className="top-bar">
      <div className="top-bar-left">
        {activeView !== 'dashboard' && (
          <button type="button" className="top-bar-back-btn" onClick={goBack} title={t('topbar.back')} aria-label={t('topbar.back')}>
            <ArrowLeft size={16} />
          </button>
        )}
        <span className="top-bar-title">{title}</span>
      </div>

      <div className="top-bar-center">
        <button
          className="global-search-trigger"
          onClick={() => setIsCommandPaletteOpen(true)}
          title={`${modKey} K`}
          aria-label={t('topbar.searchPlaceholder')}
        >
          <span className="search-placeholder-group">
            <Search size={13} />
            <span>{t('topbar.searchPlaceholder')}</span>
          </span>
          <span className="kbd-group">
            <span className="kbd-shortcut">{modKey}</span>
            <span className="kbd-shortcut">K</span>
          </span>
        </button>
      </div>

      <div className="top-bar-right">
        <button className="top-bar-btn" onClick={() => setActiveView('docs')} title={t('topbar.guide')} aria-label={t('topbar.guide')}>
          <CircleHelp size={16} />
        </button>
        <button className="top-bar-btn theme-toggle" onClick={toggleTheme} title={t('topbar.toggleTheme')} aria-label={t('topbar.toggleTheme')}>
          {isDark ? <Moon size={16} /> : <Sun size={16} />}
        </button>
        <button className="top-bar-btn" onClick={() => setActiveView('settings')} title={t('topbar.settings')} aria-label={t('topbar.settings')}>
          <Settings size={16} />
        </button>
      </div>
    </header>
  );
};
