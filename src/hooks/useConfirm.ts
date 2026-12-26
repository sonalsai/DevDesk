import { useCallback } from 'react';
import { useWorkspace } from './useWorkspace';

/** Asks before something is deleted, unless the user turned that off in Settings. */
export function useConfirm(): (question: string) => boolean {
  const { confirmDestructive } = useWorkspace().data.settings;
  return useCallback((question) => !confirmDestructive || window.confirm(question), [confirmDestructive]);
}
