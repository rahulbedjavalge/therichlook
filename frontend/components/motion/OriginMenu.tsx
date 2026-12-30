'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

/** A drop-down that grows out of the button that opened it, and opens upward when there is no room below. */
export default function OriginMenu({ button, buttonClassName = '', children }: {
  button: ReactNode;
  buttonClassName?: string;
  /** Links and buttons. The menu closes when one is used. */
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState({ up: false, left: false });
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  const toggle = () => {
    const box = trigger.current!.getBoundingClientRect();
    setPlace({ up: window.innerHeight - box.bottom < 260 && box.top > 260, left: box.left < window.innerWidth / 2 });
    setOpen(!open);
  };

  return (
    <div
      ref={root}
      className="relative"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          setOpen(false);
          trigger.current?.focus();
        }
      }}
      onBlur={(e) => {
        if (e.relatedTarget && !root.current?.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <button ref={trigger} type="button" aria-expanded={open} onClick={toggle} className={buttonClassName}>
        {button}
      </button>
      <div
        onClick={() => setOpen(false)}
        className={`origin-menu ${open ? 'is-open' : ''} absolute z-50 min-w-[14rem] bg-white py-2 text-plum ${
          place.up ? 'bottom-full mb-2' : 'top-full mt-2'
        } ${place.left ? 'left-0' : 'right-0'}`}
        style={{ transformOrigin: `${place.up ? 'bottom' : 'top'} ${place.left ? 'left' : 'right'}` }}
      >
        {children}
      </div>
    </div>
  );
}
