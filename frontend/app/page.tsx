import Image from 'next/image';
import Link from 'next/link';
import PageShell from '@/components/site/PageShell';
import Hours from '@/components/site/Hours';
import { Contact } from '@/components/site/SalonInfo';
import { bookingHref, featuredServices, formatDuration, formatPrice, priceLabel } from '@/content/site';
import { getLooks, getMenu } from '@/lib/catalog';

export default async function Home() {
  const [{ categories, currency }, { looks }] = await Promise.all([getMenu(), getLooks()]);
  const [lead, ...others] = looks;
  const rest = others.slice(0, 4);
  const services = categories.flatMap((c) => c.services);
  const featured = services
    .filter((s) => featuredServices.includes(s.slug))
    .sort((a, b) => featuredServices.indexOf(a.slug) - featuredServices.indexOf(b.slug));
  const menu = featured.length >= 4 ? featured : services.slice(0, 7);

  return (
    <PageShell overlay>
      <section className="on-dark relative isolate flex min-h-[720px] items-end overflow-hidden bg-plum text-white sm:h-[92svh] sm:max-h-[980px] lg:items-center">
        <Image
          src="/images/studies/hero.webp"
          alt="Long chestnut waves turning copper at the ends"
          fill
          priority
          sizes="100vw"
          className="-z-20 object-cover object-[72%_0] lg:object-right"
        />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-[78%] bg-gradient-to-t from-plum via-plum/85 via-50% to-transparent lg:hidden" />
        <div className="absolute inset-x-0 top-0 -z-10 h-32 bg-gradient-to-b from-plum/80 to-transparent" />
        <div className="wrap pb-14 pt-72 sm:pb-20 lg:py-0">
          <h1 className="max-w-[11ch] font-display text-5xl leading-[1.02] tracking-[-0.015em] sm:text-7xl xl:text-[5.5rem]">
            Beautiful hair, every ordinary day
          </h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-powder">
            A unisex salon for cuts, beards, colour, skin and nails, with time set aside just for you.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/booking" className="btn-light">
              Book an appointment
            </Link>
            <Link
              href="/portfolio"
              className="inline-flex min-h-[48px] items-center border border-white/50 px-7 py-3 font-medium transition-colors hover:border-white hover:bg-white/10"
            >
              See our work
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
            <h2 className="title-lg max-w-[16ch]">What would you like done?</h2>
            <div className="flex flex-wrap gap-x-7">
              <Link href="/services?for=women" className="link py-2">
                For women
              </Link>
              <Link href="/services?for=men" className="link py-2">
                For men
              </Link>
              <Link href="/services" className="link py-2">
                All services and prices
              </Link>
            </div>
          </div>
          <ul className="mt-10 grid border-t border-line sm:mt-14 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-10 sm:border-0 lg:grid-cols-3">
            {categories.map((c) => {
              const paid = c.services.map((s) => s.price).filter((p) => p > 0);
              return (
                <li key={c.slug} className="border-b border-line sm:border-0">
                  <Link href={`/services#${c.slug}`} className="group flex items-center gap-5 py-4 sm:block sm:py-0">
                    <div className="relative h-24 w-20 flex-none overflow-hidden bg-powder sm:aspect-[5/4] sm:h-auto sm:w-full">
                      <Image
                        src={c.image}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 5rem"
                        className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                      />
                    </div>
                    <div className="sm:mt-5 sm:flex sm:items-baseline sm:justify-between sm:gap-4">
                      <h3 className="text-2xl leading-tight group-hover:text-lacquer sm:text-[1.75rem]">{c.name}</h3>
                      {paid.length > 0 && (
                        <p className="mt-1 whitespace-nowrap text-mute">From {formatPrice(Math.min(...paid), currency)}</p>
                      )}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {lead && (
        <section className="on-dark bg-plum text-white">
          <div className="grid lg:grid-cols-2">
            <Link href="/portfolio" className="group relative block min-h-[420px] overflow-hidden sm:min-h-[560px]">
              <Image src={lead.image} alt={lead.alt} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
            </Link>
            <div className="flex flex-col justify-between gap-12 px-5 py-14 sm:px-8 sm:py-20 lg:px-14">
              <div>
                <h2 className="title-lg max-w-[14ch]">Shades and shapes from the chair</h2>
                <p className="mt-5 max-w-md text-lg text-powder">
                  Find a look you like in the portfolio and bring it with you. We&rsquo;ll adapt it to your hair.
                </p>
                <Link href="/portfolio" className="btn-light mt-8">
                  Open the portfolio
                </Link>
              </div>
              <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
                {rest.map((l) => (
                  <li key={l.slug}>
                    <div className="relative aspect-[4/5]">
                      <Image src={l.image} alt={l.alt} fill sizes="(min-width: 640px) 20vw, 45vw" className="object-cover" />
                    </div>
                    <p className="mt-3 text-powder">{l.title}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      <section className="section">
        <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.35fr] lg:gap-20">
          <div>
            <h2 className="title-lg max-w-[12ch]">Pick a time that suits you</h2>
            <p className="lead mt-5 max-w-md">
              Choose a service, see the free times and book. You can check or cancel a booking from your account.
            </p>
            <Link href="/booking" className="btn-primary mt-8">
              Book an appointment
            </Link>
          </div>
          <ul className="border-t border-line">
            {menu.map((s) => (
              <li key={s.slug} className="border-b border-line">
                <Link href={bookingHref(s.slug)} className="group grid grid-cols-[1fr_auto] items-baseline gap-x-6 py-5">
                  <span className="font-display text-2xl group-hover:text-lacquer">{s.name}</span>
                  <span className="text-right text-xl tabular-nums">{priceLabel(s, currency)}</span>
                  <span className="text-mute">{s.description}</span>
                  <span className="text-right text-mute">{formatDuration(s.durationMinutes)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-powder">
        <div className="wrap grid gap-10 py-16 sm:py-20 md:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr] lg:gap-16">
          <h2 className="title-lg md:col-span-2 lg:col-span-1">Come and see us</h2>
          <address className="text-lg not-italic">
            <Contact email={false} />
          </address>
          <Hours className="content-start text-lg" />
        </div>
      </section>
    </PageShell>
  );
}
