'use client';

import { useEffect, useRef } from 'react';

/** Repeats a load every minute and when the person returns to the tab, so new online bookings appear. */
export function useRefresh(reload: () => unknown) {
  const latest = useRef(reload);
  latest.current = reload;

  useEffect(() => {
    const refresh = () => document.visibilityState === 'visible' && latest.current();
    const timer = setInterval(refresh, 60_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
}
