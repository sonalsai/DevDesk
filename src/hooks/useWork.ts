import { useEffect, useState } from 'react';

interface Work<T> {
  /** The result for the input as it is now, or null while that is being made. Use this to save, copy or judge. */
  value: T | null;
  /** The newest result there is, maybe for older input. Only for showing, so that a preview does not flicker. */
  last: T | null;
  error: string;
}

/**
 * Runs slow work shortly after its input changes.
 * Wrap `work` in useCallback: it runs again whenever the function changes.
 */
export function useWork<T>(work: () => Promise<T | null>): Work<T> {
  const [done, setDone] = useState<{ work: () => Promise<T | null>; value: T | null; error: string } | null>(null);
  useEffect(() => {
    let isStale = false;
    const finish = (value: T | null, error = '') => {
      if (!isStale) setDone({ work, value, error });
    };
    const timer = setTimeout(() => {
      work().then(finish, (err: Error) => finish(null, err.message));
    }, 120);
    return () => {
      isStale = true;
      clearTimeout(timer);
    };
  }, [work]);
  const isCurrent = done?.work === work;
  return { value: isCurrent ? done.value : null, last: done?.value ?? null, error: isCurrent ? done.error : '' };
}
