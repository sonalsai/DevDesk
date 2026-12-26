import React from 'react';
import { Star, Wrench, Code2, FolderKanban } from 'lucide-react';
import { useWorkspace, useToast } from '@/hooks';
import { getToolById } from '@/registry/toolsRegistry';

const SECTIONS = [
  { type: 'tool', title: 'Tools', icon: Wrench, empty: 'No favorite tools yet. Use the star next to a tool to add it.' },
  { type: 'snippet', title: 'Snippets', icon: Code2, empty: 'No favorite snippets yet.' },
  { type: 'project', title: 'Projects', icon: FolderKanban, empty: 'No favorite projects yet.' },
] as const;

export const FavoritesView: React.FC = () => {
  const { data, setActiveView, removeFavorite, recordHistory } = useWorkspace();
  const { showToast } = useToast();

  const handleOpen = ({ type, targetId }: (typeof data.favorites)[0]) => {
    if (type === 'tool') {
      const tool = getToolById(targetId);
      if (tool) recordHistory('tool', tool.id, tool.name, tool.description);
      setActiveView('tool', { toolId: targetId });
    } else if (type === 'snippet') setActiveView('snippets');
    else setActiveView('project-detail', { projectId: targetId });
  };

  return (
    <div className="workspace-page">
      <h1 className="page-title">Favorites</h1>
      {SECTIONS.map(({ type, title, icon, empty }) => {
        const favorites = data.favorites.filter((f) => f.type === type);

        return (
          <section key={type}>
            <div className="block-header">
              <h2 className="block-title">{title}</h2>
            </div>
            {favorites.length > 0 ? (
              <ul className="listing">
                {favorites.map((fav) => {
                  const Icon = (type === 'tool' && getToolById(fav.targetId)?.icon) || icon;
                  return (
                    <li key={fav.id}>
                      <Icon size={16} aria-hidden="true" />
                      <button className="listing-open" onClick={() => handleOpen(fav)}>
                        {fav.title}
                      </button>
                      <span className="listing-text">{fav.subtitle}</span>
                      <button
                        className="btn-icon pin-tool-btn pinned"
                        onClick={() => {
                          removeFavorite(fav.id);
                          showToast('Removed from favorites', 'info', 1500);
                        }}
                        title="Remove from favorites"
                        aria-label={`Remove ${fav.title} from favorites`}
                      >
                        <Star size={16} fill="currentColor" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="block-note">{empty}</p>
            )}
          </section>
        );
      })}
    </div>
  );
};
