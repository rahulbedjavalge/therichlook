import type { Metadata } from 'next';
import PageShell from '@/components/site/PageShell';
import PageTitle from '@/components/ui/PageTitle';
import Gallery from '@/components/portfolio/Gallery';
import { getLooks } from '@/lib/catalog';

export const metadata: Metadata = {
  title: 'Portfolio',
  description: 'Cuts, fades, colour, styling, brows and nails from The Rich Look Saloon.',
};

export default async function PortfolioPage() {
  const { looks, isSample } = await getLooks();
  return (
    <PageShell>
      <PageTitle title="Portfolio">
        <p>Cuts, fades, colour, styling, brows and nails. Open a look to see it large, then book the service behind it.</p>
        {isSample && <p className="mt-4 text-base">The illustrations stand in until the salon&rsquo;s own photos are added.</p>}
      </PageTitle>
      {looks.length > 0 ? (
        <Gallery looks={looks} />
      ) : (
        <p className="wrap py-20 text-lg text-mute">New photos are on their way. Please check back soon.</p>
      )}
    </PageShell>
  );
}
