import React from 'react';

/** The text alone: most pages load before anyone could read a spinner. */
export const LoadingFallback: React.FC<{ label?: string }> = ({ label = 'Loading...' }) => (
  <p className="workspace-page" role="status" style={{ color: 'var(--text-muted)' }}>
    {label}
  </p>
);
