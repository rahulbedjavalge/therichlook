import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import PageShell from '@/components/site/PageShell';

export const metadata: Metadata = {
  title: 'About',
  description: 'How we work at The Rich Look Saloon, from the first conversation to the finished look.',
};

const visit = [
  { title: 'We talk first', text: 'Tell us how you wear your hair, how much time you give it and what you want to change. Photos help.' },
  { title: 'You know the price', text: 'Prices and times are listed for every service. If your hair needs more, we say so before we start.' },
  { title: 'We take the time', text: 'Your appointment is booked for as long as the service needs, so nobody is rushing you out of the chair.' },
  { title: 'You can do it at home', text: 'Before you leave we show you how to recreate the finish, and what is worth using on it.' },
];

export default function AboutPage() {
  return (
    <PageShell>
      <section className="bg-lacquer text-white">
        <div className="grid lg:grid-cols-2">
          <div className="on-dark flex flex-col justify-center px-5 py-16 sm:px-8 sm:py-24 lg:pl-[max(3rem,calc((100vw-80rem)/2+3rem))] lg:pr-16">
            <h1 className="title-xl">A salon that listens before it cuts</h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-white/90">
              The Rich Look Saloon began with a simple idea: everyone deserves to feel good in their own hair. Luxury,
              for us, is care and attention, and it should feel welcoming to whoever walks in.
            </p>
          </div>
          <div className="relative min-h-[380px] sm:min-h-[520px] lg:min-h-[680px]">
            <Image src="/images/studies/chignon.webp" alt="Chestnut hair coiled into a low bun" fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2 className="title-lg max-w-[18ch]">What to expect when you visit</h2>
          <div className="mt-12 grid gap-x-16 gap-y-10 md:grid-cols-2">
            {visit.map((v) => (
              <div key={v.title} className="border-t border-plum pt-6">
                <h3 className="title-md">{v.title}</h3>
                <p className="mt-3 max-w-lg text-lg text-mute">{v.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-powder">
        <div className="wrap flex flex-col items-start gap-8 py-16 sm:py-20 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="title-lg max-w-[20ch]">Come in for a cut, or just a conversation</h2>
          <div className="flex flex-wrap gap-3">
            <Link href="/booking" className="btn-primary">
              Book an appointment
            </Link>
            <Link href="/contact" className="btn-secondary">
              Find us
            </Link>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
