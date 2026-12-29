import type { Metadata } from 'next';
import PageShell from '@/components/site/PageShell';
import PageTitle from '@/components/ui/PageTitle';
import Gallery from '@/components/portfolio/Gallery';
import { isSample } from '@/content/site';

export const metadata: Metadata = {
  title: 'Portfolio',
  description: 'Colour, cuts, styling and nails from The Rich Look Saloon.',
};

export default function PortfolioPage() {
  return (
    <PageShell>
      <PageTitle title="Portfolio">
        <p>Colour, cuts, styling and nails. Open a look to see it large, then book the service behind it.</p>
        {isSample && <p className="mt-4 text-base">These are illustrations, standing in until the salon&rsquo;s own photos are added.</p>}
      </PageTitle>
      <Gallery />
    </PageShell>
  );
}
