'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import Photo from '@/components/motion/Photo';
import PillTabs from '@/components/motion/PillTabs';
import TiltStrip from '@/components/motion/TiltStrip';
import { hairstyles } from '@/content/hairstyles';
import { bookingHref, type Audience } from '@/content/site';

const options: { value: Audience; label: string }[] = [
  { value: 'everyone', label: 'All' },
  { value: 'women', label: 'Women' },
  { value: 'men', label: 'Men' },
];

const credits = Array.from(new Set(hairstyles.map((h) => h.photo.by))).join(', ');

/** Hairstyles in a strip that can be dragged. Each one leads to booking the service behind it. */
export default function Lookbook({ bookable }: { bookable: string[] }) {
  const [who, setWho] = useState<Audience>('everyone');
  const shown = hairstyles.filter((h) => who === 'everyone' || h.audience === who);

  return (
    <section className="on-dark overflow-hidden bg-plum py-16 text-white sm:py-24">
      <div className="wrap reveal flex flex-wrap items-end justify-between gap-x-10 gap-y-7">
        <div>
          <h2 className="title-xl max-w-[13ch]">Which one is you?</h2>
          <p className="mt-5 max-w-md text-lg text-powder">Pick a style as a starting point. We&rsquo;ll shape it to your hair and your week.</p>
        </div>
        <PillTabs label="Show hairstyles for" options={options} value={who} onChange={setWho} dark />
      </div>
      <div className="mt-6 sm:mt-10">
        <TiltStrip key={who} label="Hairstyles">
          {shown.map((h, i) => (
            <li key={h.name} className="arrive w-[72vw] max-w-[23rem] sm:w-[23rem]" style={{ '--i': Math.min(i, 4) } as React.CSSProperties}>
              <Link href={bookingHref(bookable.includes(h.service) ? h.service : undefined)} draggable={false} className="group block">
                <div className="relative aspect-[3/4] overflow-hidden bg-plum-light">
                  <Photo src={h.photo.src} alt={h.photo.alt} fill draggable={false} sizes="(min-width: 640px) 23rem, 72vw" className="object-cover group-hover:scale-[1.05]" />
                </div>
                <div className="mt-5 flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-3xl leading-tight">{h.name}</h3>
                    <p className="mt-1 text-powder">{h.note}</p>
                  </div>
                  <ArrowUpRight aria-hidden className="mt-2 flex-none transition-transform duration-500 group-hover:-translate-y-1 group-hover:translate-x-1" />
                </div>
                <span className="sr-only">Book this style</span>
              </Link>
            </li>
          ))}
        </TiltStrip>
        <p className="wrap mt-6 text-sm leading-relaxed text-powder/80">
          Style ideas, not our own clients. Photos from Unsplash by {credits}.
        </p>
      </div>
    </section>
  );
}
