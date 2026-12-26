import React, { useEffect, Suspense, lazy } from 'react';
import { useWorkspace } from '@/hooks';
import { TopBar } from './TopBar';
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
const AllToolsView = lazy(() => import('../views/workspace/AllToolsView').then((m) => ({ default: m.AllToolsView })));
const FavoritesView = lazy(() => import('../views/workspace/FavoritesView').then((m) => ({ default: m.FavoritesView })));
const RecentView = lazy(() => import('../views/workspace/RecentView').then((m) => ({ default: m.RecentView })));
const SettingsView = lazy(() => import('../views/SettingsView').then((m) => ({ default: m.SettingsView })));
const ApiClientView = lazy(() => import('../views/api/ApiClientView').then((m) => ({ default: m.ApiClientView })));
const CollectionsManagerView = lazy(() => import('../views/api/CollectionsManagerView').then((m) => ({ default: m.CollectionsManagerView })));
const EnvironmentsView = lazy(() => import('../views/api/EnvironmentsView').then((m) => ({ default: m.EnvironmentsView })));
const GraphqlView = lazy(() => import('../views/api/GraphqlView').then((m) => ({ default: m.GraphqlView })));
const RealtimeView = lazy(() => import('../views/api/RealtimeView').then((m) => ({ default: m.RealtimeView })));
const MockServerView = lazy(() => import('../views/api/MockServerView').then((m) => ({ default: m.MockServerView })));
const OpenApiExplorerView = lazy(() => import('../views/api/OpenApiExplorerView').then((m) => ({ default: m.OpenApiExplorerView })));
const DocsGuideView = lazy(() => import('../views/DocsGuideView').then((m) => ({ default: m.DocsGuideView })));

export const AppShell: React.FC = () => {
  const { activeView, selectedToolId, setActiveView, isCommandPaletteOpen, setIsCommandPaletteOpen } = useWorkspace();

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

      // Esc -> Close the palette
      if (e.key === 'Escape') {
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
      case 'all-tools':
        return <AllToolsView />;
      case 'tool': {
        const tool = selectedToolId ? getToolById(selectedToolId) : null;
        if (!tool) return <AllToolsView />;
        const ToolComponent = tool.component;
        return (
          <ErrorBoundary componentName={tool.name} onReset={() => setActiveView('all-tools')}>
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
        return <ApiClientView />;
      case 'collections':
        return <CollectionsManagerView />;
      case 'environments':
        return <EnvironmentsView />;
      case 'graphql':
        return <GraphqlView />;
      case 'realtime':
        return <RealtimeView />;
      case 'mock-server':
        return <MockServerView />;
      case 'openapi-explorer':
        return <OpenApiExplorerView />;
      default:
        return <HomeDashboard />;
    }
  };

  return (
    <div className="app-container">
      {/* Floating sidebar island */}
      <Sidebar />

      {/* Content column: glass top bar + workspace */}
      <div className="app-column">
        <TopBar />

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
