import Link from 'next/link';
import PageShell from '@/components/site/PageShell';

export default function NotFound() {
  return (
    <PageShell>
      <div className="wrap py-24 sm:py-36">
        <h1 className="title-xl max-w-[14ch]">We couldn&rsquo;t find that page</h1>
        <p className="lead mt-5">It may have moved. Try the services list, or book straight away.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/services" className="btn-primary">See services</Link>
          <Link href="/booking" className="btn-secondary">Book</Link>
        </div>
      </div>
    </PageShell>
  );
}
