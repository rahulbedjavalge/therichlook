'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

const HOLD_MS = 1100;

/**
 * Press and hold to confirm something that cannot be taken back. A short press,
 * or a click from a screen reader or voice control, calls `onTap` instead, where
 * the page should offer a normal yes or no.
 */
export default function HoldButton({ onConfirm, onTap, disabled, className = '', children, holdingLabel = 'Keep holding' }: {
  onConfirm: () => void;
  onTap: () => void;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
  holdingLabel?: string;
}) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const confirmed = useRef(false);

  const stop = () => {
    clearTimeout(timer.current);
    setHolding(false);
    // The click that follows letting go comes first; any later one is a new press.
    setTimeout(() => (confirmed.current = false), 50);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  const start = () => {
    if (disabled || holding) return;
    confirmed.current = false;
    setHolding(true);
    timer.current = setTimeout(() => {
      confirmed.current = true;
      setHolding(false);
      onConfirm();
    }, HOLD_MS);
  };

  return (
    <button
      type="button"
      disabled={disabled}
      title="Hold to confirm"
      onPointerDown={(e) => e.button === 0 && start()}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          // Stops a held Enter key from clicking over and over.
          if (e.key === 'Enter') e.preventDefault();
          if (!e.repeat) start();
        }
      }}
      onKeyUp={(e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const short = holding;
        stop();
        if (e.key === 'Enter' && short) onTap();
      }}
      onBlur={stop}
      onClick={() => {
        if (confirmed.current) confirmed.current = false;
        else onTap();
      }}
      className={`hold-button ${holding ? 'is-holding' : ''} ${className}`}
      style={{ '--hold': `${HOLD_MS}ms` } as React.CSSProperties}
    >
      <span className="relative grid">
        <span className={`transition-opacity [grid-area:1/1] ${holding ? 'opacity-0' : ''}`}>{children}</span>
        <span aria-hidden className={`transition-opacity [grid-area:1/1] ${holding ? '' : 'opacity-0'}`}>{holdingLabel}</span>
      </span>
      {/* The same words in white, uncovered as the fill moves across. */}
      <span aria-hidden className="hold-button-fill">{holdingLabel}</span>
    </button>
  );
}
