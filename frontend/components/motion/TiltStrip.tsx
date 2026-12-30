'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

/**
 * A sideways strip that can be scrolled, swiped, dragged or stepped. Its cards lean
 * with the speed of the movement and settle upright when it stops.
 */
export default function TiltStrip({ label, children }: { label: string; children: ReactNode }) {
  const strip = useRef<HTMLUListElement>(null);
  const [ends, setEnds] = useState({ start: true, end: false });

  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let last = el.scrollLeft;
    let lean = 0;
    let frame = 0;

    const tick = () => {
      const speed = el.scrollLeft - last;
      last = el.scrollLeft;
      const target = reduced.matches ? 0 : Math.max(-9, Math.min(9, speed * 0.22));
      lean += (target - lean) * 0.16;
      if (Math.abs(lean) < 0.02 && speed === 0) {
        el.style.setProperty('--lean', '0');
        frame = 0;
        return;
      }
      el.style.setProperty('--lean', lean.toFixed(3));
      frame = requestAnimationFrame(tick);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(tick);
      setEnds({ start: el.scrollLeft < 8, end: el.scrollLeft > el.scrollWidth - el.clientWidth - 8 });
    };

    // Dragging with a mouse. Touch and trackpads already scroll by themselves.
    let from: { x: number; left: number } | null = null;
    let dragged = false;
    let speed = 0;
    let glide = 0;
    const down = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      cancelAnimationFrame(glide);
      from = { x: e.clientX, left: el.scrollLeft };
      dragged = false;
      speed = 0;
    };
    const move = (e: PointerEvent) => {
      if (!from) return;
      const x = e.clientX - from.x;
      if (Math.abs(x) > 5) {
        dragged = true;
        el.classList.add('is-dragging');
      }
      const before = el.scrollLeft;
      if (dragged) el.scrollLeft = from.left - x;
      speed = el.scrollLeft - before;
    };
    const up = () => {
      if (!from) return;
      from = null;
      const coast = () => {
        speed *= 0.94;
        el.scrollLeft += speed;
        if (Math.abs(speed) > 0.6) glide = requestAnimationFrame(coast);
        else el.classList.remove('is-dragging');
      };
      if (reduced.matches) el.classList.remove('is-dragging');
      else coast();
    };
    // A drag that ends on a card must not open it.
    const click = (e: MouseEvent) => {
      if (dragged) {
        e.preventDefault();
        e.stopPropagation();
        dragged = false;
      }
    };
    const noGhost = (e: DragEvent) => e.preventDefault();

    onScroll();
    el.addEventListener('scroll', onScroll, { passive: true });
    el.addEventListener('pointerdown', down);
    el.addEventListener('click', click, true);
    el.addEventListener('dragstart', noGhost);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    const observer = new ResizeObserver(onScroll);
    observer.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(glide);
      observer.disconnect();
      el.removeEventListener('scroll', onScroll);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('click', click, true);
      el.removeEventListener('dragstart', noGhost);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, []);

  const step = (by: number) => {
    const el = strip.current!;
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ left: by * Math.min(el.clientWidth * 0.7, 760), behavior: smooth ? 'smooth' : 'auto' });
  };
  const arrow = 'inline-flex h-12 w-12 items-center justify-center rounded-full border border-current transition-opacity disabled:opacity-30';

  return (
    <div>
      <ul ref={strip} aria-label={label} className="tilt-strip">
        {children}
      </ul>
      <div className="wrap mt-8 flex gap-3">
        <button type="button" aria-label="Back" disabled={ends.start} onClick={() => step(-1)} className={arrow}>
          <ArrowLeft aria-hidden size={20} />
        </button>
        <button type="button" aria-label="Forward" disabled={ends.end} onClick={() => step(1)} className={arrow}>
          <ArrowRight aria-hidden size={20} />
        </button>
      </div>
    </div>
  );
}
