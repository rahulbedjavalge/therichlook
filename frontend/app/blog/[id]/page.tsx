import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import PageShell from '@/components/site/PageShell';
import { articles, formatDate } from '@/content/journal';

type Props = { params: { id: string } };

export const generateStaticParams = () => articles.map((a) => ({ id: a.slug }));

export function generateMetadata({ params }: Props): Metadata {
  const a = articles.find((x) => x.slug === params.id);
  return a ? { title: a.title, description: a.excerpt } : {};
}

export default function ArticlePage({ params }: Props) {
  const article = articles.find((a) => a.slug === params.id);
  if (!article) notFound();
  const more = articles.filter((a) => a !== article).slice(0, 3);

  return (
    <PageShell>
      <article>
        <header className="bg-powder">
          <div className="grid lg:grid-cols-2">
            <div className="flex flex-col justify-center px-5 py-14 sm:px-8 sm:py-20 lg:pl-[max(3rem,calc((100vw-80rem)/2+3rem))] lg:pr-16">
              <Link href="/blog" className="link w-fit py-1">
                Journal
              </Link>
              <h1 className="title-xl mt-6">{article.title}</h1>
              <p className="mt-6 text-mute">{article.category}, {formatDate(article.date)}</p>
            </div>
            <div className="relative min-h-[320px] sm:min-h-[460px] lg:min-h-[580px]">
              <Image src={article.image} alt={article.alt} fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
            </div>
          </div>
        </header>
        <div className="mx-auto max-w-[42rem] px-5 py-14 text-lg leading-relaxed sm:py-20">
          {article.body.map((b, i) => {
            if ('h' in b) return <h2 key={i} className="title-md mb-3 mt-12">{b.h}</h2>;
            if ('list' in b)
              return (
                <ul key={i} className="list-disc space-y-2 pl-5 marker:text-lacquer">
                  {b.list.map((t) => <li key={t}>{t}</li>)}
                </ul>
              );
            return <p key={i} className={i === 0 ? 'font-display text-2xl leading-snug' : ''}>{b.p}</p>;
          })}
          <div className="mt-14 border-t border-plum pt-8">
            <p className="title-md">Want a hand with it?</p>
            <Link href="/booking" className="btn-primary mt-5">
              Book an appointment
            </Link>
          </div>
        </div>
      </article>
      <aside className="border-t border-line">
        <div className="wrap py-14">
          <h2 className="title-lg">Keep reading</h2>
          <ul className="mt-8 grid gap-x-8 md:grid-cols-3">
            {more.map((a) => (
              <li key={a.slug}>
                <Link href={`/blog/${a.slug}`} className="group block border-t border-line py-6">
                  <p className="text-mute">{a.category}</p>
                  <p className="mt-1 font-display text-2xl leading-snug group-hover:text-lacquer">{a.title}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </PageShell>
  );
}
