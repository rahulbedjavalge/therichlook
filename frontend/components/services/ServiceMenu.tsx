'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { bookingHref, formatDuration, priceLabel, type Audience } from '@/content/site';
import type { Menu } from '@/lib/catalog';

const options: { value: Audience; label: string }[] = [
  { value: 'everyone', label: 'Everyone' },
  { value: 'women', label: 'For women' },
  { value: 'men', label: 'For men' },
];

/** The full menu. "For women" and "For men" also keep the services meant for everyone. */
export default function ServiceMenu({ categories, currency }: Pick<Menu, 'categories' | 'currency'>) {
  const [who, setWho] = useState<Audience>('everyone');

  // Lets other pages link straight to a filtered menu, as in /services?for=men.
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get('for');
    if (asked === 'women' || asked === 'men') setWho(asked);
  }, []);

  const choose = (value: Audience) => {
    setWho(value);
    window.history.replaceState(null, '', value === 'everyone' ? '/services' : `/services?for=${value}`);
  };

  const shown = categories
    .map((c) => ({
      ...c,
      services: who === 'everyone' ? c.services : c.services.filter((s) => s.audience === 'everyone' || s.audience === who),
    }))
    .filter((c) => c.services.length > 0);

  return (
    <>
      <div className="wrap pt-10">
        <div role="group" aria-label="Show services for" className="flex flex-wrap gap-2">
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              aria-pressed={who === o.value}
              onClick={() => choose(o.value)}
              className={`min-h-[44px] border px-5 transition-colors ${
                who === o.value ? 'border-plum bg-plum text-white' : 'border-line hover:border-plum'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      <nav aria-label="Service types" className="sticky top-20 z-30 mt-6 border-b border-line bg-white">
        <ul className="wrap flex gap-7 overflow-x-auto">
          {shown.map((c) => (
            <li key={c.slug} className="flex-none">
              <a href={`#${c.slug}`} className="inline-flex min-h-[52px] items-center underline-offset-8 hover:underline">
                {c.name}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {shown.map((c, i) => (
        <section key={c.slug} id={c.slug} className="scroll-mt-32 border-b border-line last:border-0">
          <div className="wrap grid gap-8 py-12 sm:py-16 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
            <div className="grid grid-cols-[7rem_1fr] items-center gap-5 sm:grid-cols-[12rem_1fr] sm:gap-8 lg:sticky lg:top-40 lg:block lg:self-start">
              <div className="relative aspect-[4/5] overflow-hidden bg-powder lg:aspect-[5/4]">
                <Image src={c.image} alt="" fill priority={i === 0} sizes="(min-width: 1024px) 36vw, 12rem" className="object-cover" />
              </div>
              <div className="lg:mt-6">
                <h2 className="title-lg">{c.name}</h2>
                {c.intro && <p className="mt-3 max-w-md text-mute sm:text-lg">{c.intro}</p>}
              </div>
            </div>
            <ul className="self-start border-t border-line">
              {c.services.map((s) => (
                <li key={s.slug} className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 border-b border-line py-5">
                  <h3 className="text-2xl">{s.name}</h3>
                  <p className="text-right text-xl tabular-nums">{priceLabel(s, currency)}</p>
                  <p className="text-mute">
                    {s.description} <span className="whitespace-nowrap">{formatDuration(s.durationMinutes)}.</span>
                  </p>
                  <Link href={bookingHref(s.slug)} className="link py-2 text-right" aria-label={`Book ${s.name}`}>
                    Book
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ))}
    </>
  );
}
