import React from 'react';
import { FavoriteButton } from './FavoriteButton';

interface ToolLayoutProps {
  toolId: string;
  title: string;
  /** Saved with the favorite, and shown when you point at the name */
  description: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export const ToolLayout: React.FC<ToolLayoutProps> = ({ toolId, title, description, actions, children }) => (
  <div className="tool-workspace">
    <div className="tool-header">
      <h1 className="page-title" title={description}>
        {title}
      </h1>
      <FavoriteButton id={toolId} name={title} description={description} />
      {actions && <div className="tool-toolbar">{actions}</div>}
    </div>

    {children}
  </div>
);
