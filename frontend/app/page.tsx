import Image from 'next/image';
import Link from 'next/link';
import PageShell from '@/components/site/PageShell';
import Hours from '@/components/site/Hours';
import { Contact } from '@/components/site/SalonInfo';
import Lookbook from '@/components/home/Lookbook';
import ServiceIndex from '@/components/home/ServiceIndex';
import Magnetic from '@/components/motion/Magnetic';
import Photo from '@/components/motion/Photo';
import { bookingHref, featuredServices, formatDuration, priceLabel } from '@/content/site';
import { photos } from '@/content/photos';
import { getMenu } from '@/lib/catalog';

const title = ['Beautiful hair,', 'every ordinary', 'day'];
const promise =
  'Sit down. Tell us about your mornings, your hair and what you never liked about it. Then close your eyes for a while. We are a salon for women, men and anyone in between, and we are in no hurry.';

export default async function Home() {
  const { categories, currency } = await getMenu();
  const services = categories.flatMap((c) => c.services);
  const featured = services
    .filter((s) => featuredServices.includes(s.slug))
    .sort((a, b) => featuredServices.indexOf(a.slug) - featuredServices.indexOf(b.slug));
  const menu = featured.length >= 4 ? featured : services.slice(0, 7);

  return (
    <PageShell overlay>
      <section className="on-dark relative isolate flex min-h-[720px] items-end overflow-hidden bg-plum text-white sm:h-[100svh] sm:max-h-[1100px]">
        <div className="absolute inset-x-0 top-0 -z-20 h-[78%] overflow-hidden lg:left-[24%] lg:h-full">
          <Image src={photos.hero.src} alt={photos.hero.alt} fill priority sizes="(min-width: 1024px) 76vw, 180vw" className="settle object-cover object-[52%_20%]" />
          <div className="absolute inset-0 hidden bg-gradient-to-r from-plum via-plum/60 via-25% to-transparent to-55% lg:block" />
        </div>
        <div className="absolute inset-x-0 bottom-0 -z-10 h-[78%] bg-gradient-to-t from-plum via-plum/85 via-50% to-transparent lg:hidden" />
        <div className="absolute inset-x-0 top-0 -z-10 h-32 bg-gradient-to-b from-plum/80 to-transparent" />
        <div className="wrap pb-14 pt-72 sm:pb-20">
          <h1 className="font-display text-5xl leading-[1.02] tracking-[-0.015em] sm:text-7xl lg:text-[6.25rem]">
            {title.map((line, i) => (
              <span key={line} className="rise" style={{ '--i': i } as React.CSSProperties}>
                <span>{line} </span>
              </span>
            ))}
          </h1>
          <div className="arrive mt-8 lg:flex lg:items-center lg:gap-12" style={{ '--i': 4 } as React.CSSProperties}>
            <Magnetic>
              <Link href="/booking" className="btn-light">
                Book an appointment
              </Link>
            </Magnetic>
            <p className="mt-6 max-w-sm text-lg leading-relaxed text-powder lg:mt-0">
              A unisex salon for cuts, beards, colour, skin and nails.
            </p>
          </div>
        </div>
      </section>

      <section className="wrap py-24 sm:py-36 lg:py-44">
        <p className="mx-auto max-w-[62rem] font-display text-[1.75rem] leading-[1.3] sm:text-4xl sm:leading-[1.3] lg:text-[3.25rem] lg:leading-[1.25]">
          {promise.split(' ').map((w, i) => (
            <span key={i} className="word">
              {w}{' '}
            </span>
          ))}
        </p>
      </section>

      <Lookbook bookable={services.map((s) => s.slug)} />

      <section className="section">
        <div className="wrap">
          <div className="reveal mb-10 flex flex-wrap items-end justify-between gap-x-10 gap-y-4 sm:mb-14">
            <h2 className="title-xl max-w-[14ch]">What would you like done?</h2>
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
          <ServiceIndex categories={categories} currency={currency} />
        </div>
      </section>

      <section className="grid bg-powder lg:grid-cols-2">
        <div className="relative min-h-[420px] overflow-hidden sm:min-h-[600px]">
          <Photo src={photos.copper.src} alt={photos.copper.alt} fill sizes="(min-width: 1024px) 50vw, 100vw" className="drift object-cover object-[72%_50%]" />
        </div>
        <div className="flex flex-col justify-center px-5 py-16 sm:px-8 sm:py-24 lg:px-16">
          <h2 className="title-lg max-w-[14ch]">Pick a time that suits you</h2>
          <ul className="mt-8 border-t border-plum/20">
            {menu.map((s) => (
              <li key={s.slug} className="border-b border-plum/20">
                <Link href={bookingHref(s.slug)} className="group grid grid-cols-[1fr_auto] items-baseline gap-x-6 py-4">
                  <span className="font-display text-2xl transition-[transform,color] duration-500 ease-out group-hover:translate-x-2 group-hover:text-lacquer">{s.name}</span>
                  <span className="text-right text-lg tabular-nums">{priceLabel(s, currency)}</span>
                  <span className="text-plum/75">{formatDuration(s.durationMinutes)}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-10">
            <Magnetic>
              <Link href="/booking" className="btn-primary">
                See free times
              </Link>
            </Magnetic>
          </div>
        </div>
      </section>

      <section className="on-dark bg-lacquer text-white">
        <div className="wrap grid gap-12 py-20 sm:py-28 lg:grid-cols-[1.4fr_1fr_1.2fr] lg:gap-16">
          <h2 className="title-xl reveal max-w-[9ch]">Come and see us</h2>
          <address className="self-end text-lg not-italic">
            <Contact email={false} linkClassName="underline underline-offset-4" />
          </address>
          <Hours className="content-end self-end text-lg" />
        </div>
      </section>
    </PageShell>
  );
}
