import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import PageShell from '@/components/site/PageShell';
import Hours from '@/components/site/Hours';
import { isSample, salon } from '@/content/site';

export const metadata: Metadata = {
  title: 'Contact and opening hours',
  description: 'Where to find The Rich Look Saloon, when we are open and how to reach us.',
};

export default function ContactPage() {
  return (
    <PageShell>
      <div className="grid lg:min-h-[720px] lg:grid-cols-[1.2fr_1fr]">
        <div className="flex flex-col justify-center px-5 py-14 sm:px-8 sm:py-20 lg:pl-[max(3rem,calc((100vw-80rem)/2+3rem))] lg:pr-16">
          <h1 className="title-xl">Visit or call</h1>
          <div className="mt-12 grid gap-10 text-lg sm:grid-cols-2">
            <address className="not-italic">
              <h2 className="title-md mb-3">Find us</h2>
              {salon.address.map((l) => (
                <p key={l}>{l}</p>
              ))}
            </address>
            <div>
              <h2 className="title-md mb-3">Get in touch</h2>
              <a href={salon.phoneHref} className="link block w-fit py-1">
                {salon.phone}
              </a>
              <a href={`mailto:${salon.email}`} className="link block w-fit py-1">
                {salon.email}
              </a>
            </div>
            <div className="sm:col-span-2">
              <h2 className="title-md mb-3">Opening hours</h2>
              <Hours />
            </div>
          </div>
          <Link href="/booking" className="btn-primary mt-12 self-start">
            Book an appointment
          </Link>
          {isSample && <p className="mt-6 text-mute">Sample address, contact details and hours.</p>}
        </div>
        <div className="relative min-h-[360px]">
          <Image src="/images/studies/rose.webp" alt="Waves fading from berry to pale pink" fill priority sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover" />
        </div>
      </div>
    </PageShell>
  );
}
