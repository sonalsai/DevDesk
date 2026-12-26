import React from 'react';
import { Search } from 'lucide-react';
import { useWorkspace, useToast, useTranslation } from '@/hooks';
import { TOOLS_REGISTRY, getToolById } from '@/registry/toolsRegistry';
import { FavoriteButton } from '@/components/common/FavoriteButton';
import type { ToolDefinition, ToolKind } from '@/types/tools';

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };
const GROUPS: [ToolKind, string][] = [
  ['format', 'Format and convert'],
  ['image', 'Images'],
  ['encode', 'Encode and decode'],
  ['generate', 'Generate'],
  ['lookup', 'Look up and test'],
];
const modKey = /mac/i.test(navigator.userAgent) ? '⌘' : 'Ctrl';

/** Search, your favorites and every tool in groups, with your own things beside them. */
export const HomeDashboard: React.FC = () => {
  const { data, setActiveView, toggleTaskStatus, isToolFavorite, recordHistory, setIsCommandPaletteOpen } = useWorkspace();
  const { showToast } = useToast();
  const { t, formatRelativeTime } = useTranslation();

  const favorites = TOOLS_REGISTRY.filter((tool) => isToolFavorite(tool.id));
  const groups = GROUPS.map(([kind, title]) => ({
    title,
    tools: TOOLS_REGISTRY.filter((tool) => tool.kind === kind && !isToolFavorite(tool.id)),
  })).filter((group) => group.tools.length > 0);
  const openTasks = data.tasks
    .filter((task) => task.status !== 'done')
    .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);

  const openTool = (tool: ToolDefinition) => {
    recordHistory('tool', tool.id, tool.name, tool.description);
    setActiveView('tool', { toolId: tool.id });
  };

  const handleOpenRecent = (item: (typeof data.history)[0]) => {
    if (item.type === 'tool') {
      const tool = getToolById(item.targetId);
      if (tool) openTool(tool);
    } else if (item.type === 'snippet') setActiveView('snippets');
    else if (item.type === 'project') setActiveView('project-detail', { projectId: item.targetId });
  };

  const renderTool = (tool: ToolDefinition, iconSize: number) => (
    <li key={tool.id}>
      <tool.icon size={iconSize} className={`kind-${tool.kind}`} aria-hidden="true" />
      <div>
        <button className="tool-card-open" onClick={() => openTool(tool)}>
          {tool.name}
        </button>
        <p>{tool.summary}</p>
      </div>
      <FavoriteButton id={tool.id} name={tool.name} description={tool.description} />
    </li>
  );

  return (
    <div className="home">
      <h1 className="sr-only">{t('nav.allTools')}</h1>
      <button className="home-search" onClick={() => setIsCommandPaletteOpen(true)}>
        <Search size={19} />
        <span>Search tools, pages and saved items</span>
        <kbd className="kbd-shortcut">{modKey} K</kbd>
      </button>

      <div className="home-columns">
        <div className="home-main">
          {favorites.length > 0 && (
            <section>
              <div className="block-header">
                <h2 className="block-title">{t('nav.favorites')}</h2>
                {data.favorites.length > favorites.length && (
                  <button className="btn btn-subtle btn-sm" onClick={() => setActiveView('favorites')}>
                    View all
                  </button>
                )}
              </div>
              <ul className="tool-cards">{favorites.map((tool) => renderTool(tool, 22))}</ul>
            </section>
          )}

          {groups.map(({ title, tools }) => (
            <section key={title}>
              <div className="block-header">
                <h2 className="block-title">{title}</h2>
              </div>
              <ul className="tool-rows">{tools.map((tool) => renderTool(tool, 20))}</ul>
            </section>
          ))}
        </div>

        <div className="home-side">
          <section>
            <div className="block-header">
              <h2 className="block-title">{t('nav.tasks')}</h2>
              <button className="btn btn-subtle btn-sm" onClick={() => setActiveView('tasks')}>
                View all
              </button>
            </div>
            <div className="side-rows">
              {openTasks.slice(0, 5).map((task) => (
                <div key={task.id}>
                  <button
                    className="task-checkbox-circle"
                    role="checkbox"
                    aria-checked={false}
                    aria-label={`Mark "${task.title}" as done`}
                    title="Mark as done"
                    onClick={() => {
                      toggleTaskStatus(task.id);
                      showToast('Task completed', 'success', 1500);
                    }}
                  />
                  <span className="dash-task-title">{task.title}</span>
                  {task.priority === 'high' && <span className="priority-tag priority-high">High</span>}
                </div>
              ))}
            </div>
            {openTasks.length === 0 && <p className="block-note">No open tasks.</p>}
          </section>

          <section>
            <div className="block-header">
              <h2 className="block-title">{t('nav.recent')}</h2>
              {data.history.length > 0 && (
                <button className="btn btn-subtle btn-sm" onClick={() => setActiveView('recent')}>
                  View all
                </button>
              )}
            </div>
            <div className="side-rows">
              {data.history.slice(0, 5).map((item) => (
                <button key={item.id} className="recent-item" onClick={() => handleOpenRecent(item)}>
                  <span>{item.title}</span>
                  <span>{formatRelativeTime(item.timestamp)}</span>
                </button>
              ))}
            </div>
            {data.history.length === 0 && <p className="block-note">Tools you open are listed here.</p>}
          </section>

          {data.scratchpad.content && (
            <section>
              <div className="block-header">
                <h2 className="block-title">{t('nav.scratchpad')}</h2>
                <button className="btn btn-subtle btn-sm" onClick={() => setActiveView('scratchpad')}>
                  Open
                </button>
              </div>
              <button
                className="scratchpad-preview-box"
                onClick={() => setActiveView('scratchpad')}
                title="Open the scratchpad"
              >
                {data.scratchpad.content.slice(0, 320)}
              </button>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
