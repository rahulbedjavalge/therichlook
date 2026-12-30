'use client';

import { useEffect, useRef, useState, type ButtonHTMLAttributes } from 'react';
import { Check } from 'lucide-react';

/**
 * A button that turns into its own progress bar while `busy`, then shows a tick
 * if the work succeeded. The bar slows as it goes, because the real time is unknown.
 */
export default function ProgressButton({ busy, failed = false, className = 'btn-primary', disabled, children, ...props }:
  ButtonHTMLAttributes<HTMLButtonElement> & {
    busy: boolean;
    /** Set when the last attempt went wrong, so that no tick is shown. */
    failed?: boolean;
  }) {
  const [done, setDone] = useState(false);
  const was = useRef(busy);

  useEffect(() => {
    const finished = was.current && !busy;
    was.current = busy;
    if (busy) setDone(false);
    if (!finished || failed) return;
    setDone(true);
    const id = setTimeout(() => setDone(false), 1400);
    return () => clearTimeout(id);
  }, [busy, failed]);

  return (
    <button
      {...props}
      disabled={disabled && !busy}
      aria-disabled={busy || undefined}
      onClick={(e) => (busy ? e.preventDefault() : props.onClick?.(e))}
      className={`progress-button ${busy ? 'is-busy' : ''} ${done ? 'is-done' : ''} ${className}`}
    >
      <span aria-hidden className="progress-button-bar" />
      <span className="progress-button-label">{children}</span>
      <span aria-hidden className="progress-button-tick">
        <Check size={22} strokeWidth={2.5} />
      </span>
      <span role="status" className="sr-only">{busy ? 'Working' : done ? 'Done' : ''}</span>
    </button>
  );
}
