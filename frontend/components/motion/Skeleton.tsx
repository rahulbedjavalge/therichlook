import type { ReactNode } from 'react';

/** A soft placeholder bar or block. Size it with classes. */
export function Skeleton({ className = '' }: { className?: string }) {
  return <span aria-hidden className={`skeleton block ${className}`} />;
}

/** Skeleton of a list with `rows` lines of text and a value on the right. */
export function SkeletonRows({ rows = 4 }: { rows?: number }) {
  return (
    <div className="divide-y divide-line">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center justify-between gap-6 py-5">
          <div className="flex-1 space-y-2.5">
            <Skeleton className="h-5 w-2/5" />
            <Skeleton className="h-4 w-3/5" />
          </div>
          <Skeleton className="h-5 w-16" />
        </div>
      ))}
    </div>
  );
}

/**
 * Shows `skeleton` until `ready`, then lets the content fade in over it as the
 * skeleton fades out, so nothing jumps.
 */
export function Handoff({ ready, skeleton, children }: { ready: boolean; skeleton: ReactNode; children: ReactNode }) {
  return (
    <div className="grid" aria-busy={!ready}>
      {!ready && <span role="status" className="sr-only">Loading</span>}
      <div aria-hidden className={`handoff-skeleton [grid-area:1/1] ${ready ? 'is-done' : ''}`}>{skeleton}</div>
      {ready && <div className="handoff-content min-w-0 [grid-area:1/1]">{children}</div>}
    </div>
  );
}
