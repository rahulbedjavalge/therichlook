import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import PageShell from '@/components/site/PageShell';
import PageTitle from '@/components/ui/PageTitle';
import { bookingHref, categories, formatDuration, formatPrice, isSample, services } from '@/content/site';

export const metadata: Metadata = {
  title: 'Services and prices',
  description: 'Cuts, colour, nails and skin treatments at The Rich Look Saloon, with prices and how long each takes.',
};

export default function ServicesPage() {
  return (
    <PageShell>
      <PageTitle title="Services and prices">
        <p>Tap any service to see free times. If you&rsquo;re not sure what to choose, book a cut and we&rsquo;ll talk it through.</p>
        {isSample && <p className="mt-4 text-base">Sample menu and prices, to be replaced with the salon&rsquo;s own.</p>}
      </PageTitle>

      <nav aria-label="Service types" className="sticky top-20 z-30 border-b border-line bg-white">
        <ul className="wrap flex gap-7 overflow-x-auto">
          {categories.map((c) => (
            <li key={c.id} className="flex-none">
              <a href={`#${c.id}`} className="inline-flex min-h-[52px] items-center underline-offset-8 hover:underline">
                {c.name}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {categories.map((c, i) => (
        <section key={c.id} id={c.id} className="scroll-mt-32 border-b border-line last:border-0">
          <div className="wrap grid gap-8 py-14 sm:py-20 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
            <div className="grid grid-cols-[7rem_1fr] items-center gap-5 sm:grid-cols-[12rem_1fr] sm:gap-8 lg:block">
              <div className="relative aspect-[4/5] overflow-hidden lg:aspect-[5/4] bg-powder">
                <Image src={c.image} alt={c.alt} fill priority={i === 0} sizes="(min-width: 1024px) 36vw, 12rem" className="object-cover" />
              </div>
              <div className="lg:mt-7">
                <h2 className="title-lg">{c.name}</h2>
                <p className="mt-3 max-w-md text-mute sm:text-lg">{c.intro}</p>
              </div>
            </div>
            <ul className="self-start border-t border-line">
              {services
                .filter((s) => s.category === c.id)
                .map((s) => (
                  <li key={s.slug} className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 border-b border-line py-6">
                    <h3 className="text-2xl">{s.name}</h3>
                    <p className="text-right text-xl tabular-nums">{formatPrice(s.price)}</p>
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
    </PageShell>
  );
}
