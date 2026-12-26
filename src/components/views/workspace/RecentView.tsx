import React from 'react';
import { Trash2, Wrench, Code2, FolderKanban } from 'lucide-react';
import { useWorkspace, useConfirm, useToast } from '@/hooks';
import { getToolById } from '@/registry/toolsRegistry';
import { formatRelativeTime } from '@/utils/date';

const TYPE_ICON = { tool: Wrench, snippet: Code2, project: FolderKanban };

export const RecentView: React.FC = () => {
  const { data, clearHistory, setActiveView, recordHistory } = useWorkspace();
  const { showToast } = useToast();
  const confirm = useConfirm();

  const handleOpenItem = (item: (typeof data.history)[0]) => {
    if (item.type === 'tool') {
      const tool = getToolById(item.targetId);
      if (tool) recordHistory('tool', tool.id, tool.name, tool.description);
      setActiveView('tool', { toolId: item.targetId });
    } else if (item.type === 'snippet') {
      setActiveView('snippets');
    } else if (item.type === 'project') {
      setActiveView('project-detail', { projectId: item.targetId });
    }
  };

  const handleClearHistory = () => {
    if (!confirm('Clear your recent items?')) return;
    clearHistory();
    showToast('Recent history cleared', 'info', 1500);
  };

  return (
    <div className="workspace-page">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Recent</h1>
          <p className="page-subtitle">
            Only the name, type and time are kept, in this browser. What you type into a tool is never stored here.
          </p>
        </div>
        {data.history.length > 0 && (
          <button className="btn btn-secondary" onClick={handleClearHistory}>
            <Trash2 size={16} />
            Clear history
          </button>
        )}
      </div>

      {data.history.length > 0 ? (
        <ul className="listing">
          {data.history.map((item) => {
            const Icon = (item.type === 'tool' && getToolById(item.targetId)?.icon) || TYPE_ICON[item.type];
            return (
              <li key={item.id}>
                <Icon size={16} aria-hidden="true" />
                <button className="listing-open" onClick={() => handleOpenItem(item)}>
                  {item.title}
                </button>
                <span className="listing-text">{item.subtitle}</span>
                <span className="listing-meta">{formatRelativeTime(item.timestamp)}</span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="listing-empty">Nothing here yet. Tools, snippets and projects you open will be listed.</p>
      )}
    </div>
  );
};
