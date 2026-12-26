import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { Star } from 'lucide-react';
import { useWorkspace } from '@/hooks';

interface ToolLayoutProps {
  toolId: string;
  title: string;
  description: string;
  icon: LucideIcon;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export const ToolLayout: React.FC<ToolLayoutProps> = ({
  toolId,
  title,
  description,
  icon: Icon,
  actions,
  children,
}) => {
  const { isToolFavorite, toggleFavoriteTool } = useWorkspace();
  const isFav = isToolFavorite(toolId);

  return (
    <div className="tool-workspace">
      <div className="tool-header-card">
        <div className="tool-header-left">
          <div className="tool-header-icon">
            <Icon size={20} />
          </div>
          <div>
            <div className="tool-title-row">
              <h1 className="tool-title">{title}</h1>
              <button
                className={`btn-icon pin-tool-btn ${isFav ? 'pinned' : ''}`}
                onClick={() => toggleFavoriteTool(toolId, title, description)}
                title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
                aria-pressed={isFav}
              >
                <Star size={15} fill={isFav ? 'currentColor' : 'none'} />
              </button>
            </div>
            <p className="tool-description">{description}</p>
          </div>
        </div>
      </div>

      {actions && <div className="tool-toolbar">{actions}</div>}

      {children}
    </div>
  );
};
