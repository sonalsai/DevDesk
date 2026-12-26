import React, { useEffect, useState, Suspense, lazy } from 'react';
import { Menu, Search } from 'lucide-react';
import { useWorkspace } from '@/hooks';
import { Sidebar } from './Sidebar';
import { CommandPalette } from './CommandPalette';
import { ErrorBoundary } from '../common/ErrorBoundary';
import { LoadingFallback } from '../common/LoadingFallback';
import { getToolById } from '../../registry/toolsRegistry';

// Instant critical path views
import { HomeDashboard } from '../views/workspace/HomeDashboard';
import { ScratchpadView } from '../views/workspace/ScratchpadView';
import { TasksView } from '../views/workspace/TasksView';

// Code-split extended workspace views for fast first-paint
const ProjectsView = lazy(() => import('../views/workspace/ProjectsView').then((m) => ({ default: m.ProjectsView })));
const SnippetsView = lazy(() => import('../views/workspace/SnippetsView').then((m) => ({ default: m.SnippetsView })));
const FavoritesView = lazy(() => import('../views/workspace/FavoritesView').then((m) => ({ default: m.FavoritesView })));
const RecentView = lazy(() => import('../views/workspace/RecentView').then((m) => ({ default: m.RecentView })));
const SettingsView = lazy(() => import('../views/SettingsView').then((m) => ({ default: m.SettingsView })));
const ApiLayout = lazy(() => import('../views/api/ApiLayout').then((m) => ({ default: m.ApiLayout })));
const ApiClientView = lazy(() => import('../views/api/ApiClientView').then((m) => ({ default: m.ApiClientView })));
const CollectionsManagerView = lazy(() => import('../views/api/CollectionsManagerView').then((m) => ({ default: m.CollectionsManagerView })));
const EnvironmentsView = lazy(() => import('../views/api/EnvironmentsView').then((m) => ({ default: m.EnvironmentsView })));
const GraphqlView = lazy(() => import('../views/api/GraphqlView').then((m) => ({ default: m.GraphqlView })));
const RealtimeView = lazy(() => import('../views/api/RealtimeView').then((m) => ({ default: m.RealtimeView })));
const MockServerView = lazy(() => import('../views/api/MockServerView').then((m) => ({ default: m.MockServerView })));
const OpenApiExplorerView = lazy(() => import('../views/api/OpenApiExplorerView').then((m) => ({ default: m.OpenApiExplorerView })));
const DocsGuideView = lazy(() => import('../views/DocsGuideView').then((m) => ({ default: m.DocsGuideView })));

export const AppShell: React.FC = () => {
  const { activeView, selectedToolId, selectedProjectId, setActiveView, isCommandPaletteOpen, setIsCommandPaletteOpen } = useWorkspace();
  // Phones only: the menu opens over the page
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // A new page starts at its top, not where the last one was scrolled to
  useEffect(() => {
    document.getElementById('main-content')?.scrollTo(0, 0);
  }, [activeView, selectedToolId, selectedProjectId]);

  // Listen for navigation fallback events from ErrorBoundary
  useEffect(() => {
    const handleNavigateHome = () => setActiveView('dashboard');
    window.addEventListener('devdesk:navigate-home', handleNavigateHome);
    return () => window.removeEventListener('devdesk:navigate-home', handleNavigateHome);
  }, [setActiveView]);

  // Keyboard navigation & global shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isInput =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable;

      const isMac = navigator.userAgent.toUpperCase().indexOf('MAC') >= 0;
      const cmdOrCtrl = isMac ? e.metaKey : e.ctrlKey;

      // Cmd/Ctrl + K -> Open command palette
      if (cmdOrCtrl && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(true);
        return;
      }

      // Esc -> Close the palette or the phone menu
      if (e.key === 'Escape') {
        setIsMenuOpen(false);
        if (isCommandPaletteOpen) setIsCommandPaletteOpen(false);
        return;
      }

      // Single-letter shortcuts are off while typing, in a dialog, or as part of a browser shortcut (Ctrl+S)
      if (isInput || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('[aria-modal="true"]')) return;

      // 'N' -> Quick create task
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setActiveView('tasks');
        setTimeout(() => {
          document.getElementById('quick-task-input')?.focus();
        }, 80);
        return;
      }

      // 'S' -> Open scratchpad
      if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setActiveView('scratchpad');
        return;
      }

      // '/' -> Global search palette
      if (e.key === '/') {
        e.preventDefault();
        setIsCommandPaletteOpen(true);
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCommandPaletteOpen, setIsCommandPaletteOpen, setActiveView]);

  // Render workspace content based on activeView
  const renderContent = () => {
    switch (activeView) {
      case 'dashboard':
        return <HomeDashboard />;
      case 'docs':
        return <DocsGuideView />;
      case 'scratchpad':
        return <ScratchpadView />;
      case 'tasks':
        return <TasksView />;
      case 'projects':
      case 'project-detail':
        return <ProjectsView />;
      case 'snippets':
        return <SnippetsView />;
      case 'tool': {
        const tool = selectedToolId ? getToolById(selectedToolId) : null;
        if (!tool) return <HomeDashboard />;
        const ToolComponent = tool.component;
        return (
          <ErrorBoundary componentName={tool.name} onReset={() => setActiveView('dashboard')}>
            <Suspense fallback={<LoadingFallback label={`Loading ${tool.name}...`} />}>
              <ToolComponent />
            </Suspense>
          </ErrorBoundary>
        );
      }
      case 'favorites':
        return <FavoritesView />;
      case 'recent':
        return <RecentView />;
      case 'settings':
        return <SettingsView />;
      case 'api-client':
        return <ApiLayout><ApiClientView /></ApiLayout>;
      case 'collections':
        return <ApiLayout><CollectionsManagerView /></ApiLayout>;
      case 'environments':
        return <ApiLayout><EnvironmentsView /></ApiLayout>;
      case 'graphql':
        return <ApiLayout><GraphqlView /></ApiLayout>;
      case 'realtime':
        return <ApiLayout><RealtimeView /></ApiLayout>;
      case 'mock-server':
        return <ApiLayout><MockServerView /></ApiLayout>;
      case 'openapi-explorer':
        return <ApiLayout><OpenApiExplorerView /></ApiLayout>;
      default:
        return <HomeDashboard />;
    }
  };

  return (
    <div className="app-container">
      <Sidebar isOpen={isMenuOpen} onNavigate={() => setIsMenuOpen(false)} />
      {isMenuOpen && <button className="menu-backdrop" aria-label="Close menu" onClick={() => setIsMenuOpen(false)} />}

      <div className="app-column">
        <div className="phone-bar">
          <button className="btn-icon" onClick={() => setIsMenuOpen(true)} aria-label="Open menu" aria-expanded={isMenuOpen}>
            <Menu size={20} />
          </button>
          <span>DevDesk</span>
          <button className="btn-icon" onClick={() => setIsCommandPaletteOpen(true)} aria-label="Search">
            <Search size={20} />
          </button>
        </div>

        <main className="main-workspace" id="main-content">
          <ErrorBoundary onReset={() => setActiveView('dashboard')}>
            <Suspense fallback={<LoadingFallback label="Loading view..." />}>
              {renderContent()}
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>

      <CommandPalette />
    </div>
  );
};
