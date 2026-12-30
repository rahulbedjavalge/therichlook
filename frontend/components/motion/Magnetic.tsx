'use client';

import { useRef, type ReactNode } from 'react';
import { useCalm } from './useCalm';

/** Leans its button towards a nearby pointer and springs back when it leaves. For main actions only. */
export default function Magnetic({ children, className = '' }: { children: ReactNode; className?: string }) {
  const inner = useRef<HTMLSpanElement>(null);
  const calm = useCalm();

  return (
    <span
      // The padding widens the area that attracts; the margin cancels it in the layout.
      className={`-m-4 inline-flex p-4 ${className}`}
      onPointerMove={(e) => {
        if (calm || !inner.current) return;
        const box = e.currentTarget.getBoundingClientRect();
        const x = (e.clientX - box.left - box.width / 2) * 0.22;
        const y = (e.clientY - box.top - box.height / 2) * 0.32;
        inner.current.style.transform = `translate(${x}px, ${y}px)`;
      }}
      onPointerLeave={() => {
        if (inner.current) inner.current.style.transform = '';
      }}
    >
      <span ref={inner} className="magnetic inline-flex w-full">
        {children}
      </span>
    </span>
  );
}
