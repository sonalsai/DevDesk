import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
}) => {
  return (
    <div className="listing-empty">
      <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, color: 'var(--text-primary)' }}>
        <Icon size={16} aria-hidden="true" />
        {title}
      </h3>
      <p style={{ maxWidth: '38em', margin: '4px 0 12px' }}>{description}</p>
      <div style={{ display: 'flex', gap: 8 }}>
        {actionLabel && onAction && (
          <button className="btn btn-primary" onClick={onAction}>
            {actionLabel}
          </button>
        )}
        {secondaryActionLabel && onSecondaryAction && (
          <button className="btn btn-secondary" onClick={onSecondaryAction}>
            {secondaryActionLabel}
          </button>
        )}
      </div>
    </div>
  );
};
