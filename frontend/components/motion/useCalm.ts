'use client';

import { useEffect, useState } from 'react';

/** True when movement that follows the pointer should stay off: reduced motion, or a touch screen. */
export function useCalm() {
  const [calm, setCalm] = useState(true);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)');
    const update = () => setCalm(!query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return calm;
}
