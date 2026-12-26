import React from 'react';
import { Star } from 'lucide-react';
import { useWorkspace } from '@/hooks';

/** The star that keeps a tool at the top of the home page. */
export const FavoriteButton: React.FC<{ id: string; name: string; description: string }> = ({ id, name, description }) => {
  const { isToolFavorite, toggleFavoriteTool } = useWorkspace();
  const isFav = isToolFavorite(id);

  return (
    <button
      className={`btn-icon pin-tool-btn ${isFav ? 'pinned' : ''}`}
      onClick={() => toggleFavoriteTool(id, name, description)}
      title={isFav ? 'Remove from favorites' : 'Add to favorites'}
      aria-label={isFav ? `Remove ${name} from favorites` : `Add ${name} to favorites`}
      aria-pressed={isFav}
    >
      <Star size={17} fill={isFav ? 'currentColor' : 'none'} />
    </button>
  );
};
