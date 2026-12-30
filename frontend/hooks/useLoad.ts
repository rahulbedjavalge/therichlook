'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { errorText } from '@/lib/salon';

/** Loads data when the page opens and whenever `key` changes. `reload` fetches it again. */
export function useLoad<T>(load: () => Promise<T>, key: string | null = '') {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const latest = useRef(0);
  const loader = useRef(load);
  loader.current = load;

  const reload = useCallback(async () => {
    const ticket = ++latest.current;
    try {
      const loaded = await loader.current();
      if (ticket === latest.current) {
        setData(loaded);
        setError('');
      }
    } catch (err) {
      if (ticket === latest.current) setError(errorText(err));
    }
  }, []);

  useEffect(() => {
    if (key !== null) reload();
  }, [key, reload]);

  return { data, error, reload };
}
