'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Photo from '@/components/motion/Photo';
import PillTabs from '@/components/motion/PillTabs';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { bookingHref, type Look } from '@/content/site';

/**
 * Which tiles are enlarged so that the four-column grid ends in a full row,
 * whatever number of looks the owner has added.
 */
function tile(i: number, count: number): 'large' | 'wide' | null {
  const spare = count % 4;
  if (i === 0) return spare === 0 || spare === 1 ? 'large' : 'wide';
  if (i === Math.min(5, count - 1) && (spare === 0 || spare === 2)) return 'wide';
  return null;
}

export default function Gallery({ looks }: { looks: Look[] }) {
  const filters = ['All', ...Array.from(new Set(looks.map((l) => l.kind).filter(Boolean)))];
  const [filter, setFilter] = useState('All');
  const [index, setIndex] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const shown = filter === 'All' ? looks : looks.filter((l) => l.kind === filter);
  const active = index === null ? null : shown[index];
  // The dialog is centred, so an origin measured from the middle of the window makes
  // it grow out of the picture that was chosen.
  const open = (i: number, from: HTMLElement) => {
    const box = from.getBoundingClientRect();
    const x = box.left + box.width / 2 - window.innerWidth / 2;
    const y = box.top + box.height / 2 - window.innerHeight / 2;
    dialog.current!.style.transformOrigin = `calc(50% + ${x}px) calc(50% + ${y}px)`;
    setIndex(i);
  };
  const step = (by: number) => setIndex((i) => (i === null ? i : (i + by + shown.length) % shown.length));

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (active && !d.open) d.showModal();
    if (!active && d.open) d.close();
    document.body.style.overflow = active ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [active]);

  return (
    <div className="wrap py-10 sm:py-14">
      <PillTabs label="Filter looks" options={filters.map((f) => ({ value: f, label: f }))} value={filter} onChange={setFilter} />

      <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
        {shown.map((l, i) => {
          const size = filter === 'All' ? tile(i, shown.length) : null;
          const big = size !== null;
          return (
            <li key={`${filter}/${l.slug}`} style={{ '--i': i % 4 } as React.CSSProperties} className={`arrive ${size === 'large' ? 'col-span-2 lg:row-span-2' : size === 'wide' ? 'col-span-2' : ''}`}>
              <button type="button" onClick={(e) => open(i, e.currentTarget)} className="group flex h-full w-full flex-col text-left">
                <span className={`relative block w-full overflow-hidden bg-powder ${big ? 'aspect-[4/5] lg:aspect-auto lg:min-h-[320px] lg:flex-1' : 'aspect-[4/5]'}`}>
                  <Photo
                    src={l.image}
                    alt={l.alt}
                    fill
                    priority={i < 3}
                    sizes={big ? '(min-width: 1024px) 50vw, 100vw' : '(min-width: 1024px) 25vw, 50vw'}
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                </span>
                <span className="mt-4 font-display text-2xl leading-tight group-hover:text-lacquer">{l.title}</span>
                <span className="mt-1 text-mute">{l.kind}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <dialog
        ref={dialog}
        aria-label={active?.title}
        onClose={() => setIndex(null)}
        onClick={(e) => e.target === e.currentTarget && setIndex(null)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') step(1);
          if (e.key === 'ArrowLeft') step(-1);
        }}
        className="look-dialog m-auto max-h-[94dvh] w-[min(68rem,94vw)] max-w-none overflow-y-auto bg-white p-0 text-plum backdrop:bg-plum/85"
      >
        {active && (
          <div className="grid md:grid-cols-[1.15fr_1fr]">
            <div className="relative aspect-square bg-powder md:aspect-[4/5] md:max-h-[94dvh] md:w-full">
              <Photo key={active.slug} src={active.image} alt={active.alt} fill sizes="(min-width: 768px) 55vw, 94vw" className="object-cover" />
            </div>
            <div className="flex flex-col p-6 sm:p-10">
              <button type="button" onClick={() => setIndex(null)} aria-label="Close" className="absolute right-3 top-3 inline-flex h-12 w-12 items-center justify-center bg-white">
                <X aria-hidden />
              </button>
              <div className="md:mt-auto" aria-live="polite">
                <p className="text-mute">{active.kind}</p>
                <h2 className="title-lg mt-1">{active.title}</h2>
                <p className="mt-4 text-lg">{active.note}</p>
              </div>
              <div className="mt-8 flex items-center gap-2 md:mb-auto">
                <Link href={bookingHref(active.service || undefined)} className="btn-primary mr-auto">
                  Book this look
                </Link>
                {shown.length > 1 && (
                  <>
                    <button type="button" onClick={() => step(-1)} aria-label="Previous look" className="inline-flex h-12 w-12 items-center justify-center border border-line hover:border-plum">
                      <ChevronLeft aria-hidden />
                    </button>
                    <button type="button" onClick={() => step(1)} aria-label="Next look" className="inline-flex h-12 w-12 items-center justify-center border border-line hover:border-plum">
                      <ChevronRight aria-hidden />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
