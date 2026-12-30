'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { formatPrice } from '@/content/site';
import type { Menu } from '@/lib/catalog';

/** Service groups as one large list. On a wide screen the picture beside it follows the group being pointed at. */
export default function ServiceIndex({ categories, currency }: Pick<Menu, 'categories' | 'currency'>) {
  const [on, setOn] = useState(0);

  return (
    <div className="grid gap-12 lg:grid-cols-[1.25fr_1fr] lg:gap-20">
      <ul className="border-t border-line">
        {categories.map((c, i) => {
          const paid = c.services.map((s) => s.price).filter((p) => p > 0);
          return (
            <li key={c.slug} className="reveal border-b border-line">
              <Link
                href={`/services#${c.slug}`}
                onPointerEnter={() => setOn(i)}
                onFocus={() => setOn(i)}
                className="group flex items-center gap-5 py-4 lg:py-5"
              >
                <span className="relative h-20 w-16 flex-none overflow-hidden bg-powder lg:hidden">
                  <Image src={c.image} alt="" fill sizes="4rem" className="object-cover" />
                </span>
                <span className="flex flex-1 flex-wrap items-baseline justify-between gap-x-6">
                  <span className="font-display text-[1.75rem] leading-tight transition-[transform,color] duration-500 ease-out group-hover:text-lacquer lg:text-[2.6rem] lg:group-hover:translate-x-4">
                    {c.name}
                  </span>
                  {paid.length > 0 && <span className="whitespace-nowrap text-mute">from {formatPrice(Math.min(...paid), currency)}</span>}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <div aria-hidden className="hidden lg:block">
        <div className="sticky top-28 aspect-[4/5] overflow-hidden bg-powder">
          {categories.map((c, i) => (
            <Image
              key={c.slug}
              src={c.image}
              alt=""
              fill
              sizes="38vw"
              className={`object-cover transition-[opacity,transform] duration-700 ease-out ${i === on ? 'z-10' : 'scale-110 opacity-0'}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
