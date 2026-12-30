'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** A row of choices with one pill that glides to the chosen one. */
export default function PillTabs<T extends string>({ label, options, value, onChange, dark = false }: {
  /** Read out by screen readers, such as "Show services for". */
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  /** For use on plum sections. */
  dark?: boolean;
}) {
  const row = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [ready, setReady] = useState(false);

  useIsomorphicLayoutEffect(() => {
    const el = row.current;
    if (!el) return;
    const measure = () => {
      const on = el.querySelector<HTMLElement>('[aria-pressed="true"]');
      setPill(on && { x: on.offsetLeft, y: on.offsetTop, w: on.offsetWidth, h: on.offsetHeight });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [value, options.length]);

  // The first placement is instant; only later moves glide.
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <div
      ref={row}
      role="group"
      aria-label={label}
      className={`relative isolate inline-flex max-w-full flex-wrap rounded-full p-1 ${dark ? 'bg-white/10' : 'bg-powder'}`}
    >
      {pill && (
        <span
          aria-hidden
          className={`absolute left-0 top-0 -z-10 rounded-full ${dark ? 'bg-white' : 'bg-plum'} ${ready ? 'pill-glide' : ''}`}
          style={{ width: pill.w, height: pill.h, transform: `translate(${pill.x}px, ${pill.y}px)` }}
        />
      )}
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={`min-h-[44px] whitespace-nowrap rounded-full px-5 transition-colors duration-300 ${
              on ? (dark ? 'text-plum' : 'text-white') : dark ? 'text-white hover:bg-white/10' : 'hover:bg-white/60'
            } ${on && !pill ? (dark ? 'bg-white' : 'bg-plum') : ''}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
