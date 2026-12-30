import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import Photo from '@/components/motion/Photo';
import PageShell from '@/components/site/PageShell';
import { articles, formatDate } from '@/content/journal';

export const metadata: Metadata = {
  title: 'Journal',
  description: 'Practical advice on hair, colour, nails and skin from The Rich Look Saloon.',
};

export default function JournalPage() {
  const [first, ...rest] = articles;
  return (
    <PageShell>
      <div className="wrap py-14 sm:py-20">
        <h1 className="title-xl">Journal</h1>
        <Link href={`/blog/${first.slug}`} className="group mt-10 grid bg-powder sm:mt-14 lg:grid-cols-2">
          <div className="relative aspect-[4/3] overflow-hidden lg:aspect-auto lg:min-h-[520px]">
            <Image src={first.image} alt={first.alt} fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
          </div>
          <div className="flex flex-col justify-center p-6 py-10 sm:p-12 lg:p-16">
            <p className="text-mute">{first.category}, {formatDate(first.date)}</p>
            <h2 className="title-lg mt-3 group-hover:text-lacquer">{first.title}</h2>
            <p className="mt-5 text-lg">{first.excerpt}</p>
          </div>
        </Link>
        <ul className="mt-14 grid gap-x-6 gap-y-12 md:grid-cols-3">
          {rest.map((a) => (
            <li key={a.slug}>
              <Link href={`/blog/${a.slug}`} className="group block">
                <div className="relative aspect-[4/3] overflow-hidden bg-powder">
                  <Photo src={a.image} alt={a.alt} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                </div>
                <p className="mt-5 text-mute">{a.category}, {formatDate(a.date)}</p>
                <h2 className="title-md mt-1 group-hover:text-lacquer">{a.title}</h2>
                <p className="mt-2 text-mute">{a.excerpt}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </PageShell>
  );
}
