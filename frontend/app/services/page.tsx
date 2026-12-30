import type { Metadata } from 'next';
import PageShell from '@/components/site/PageShell';
import PageTitle from '@/components/ui/PageTitle';
import ServiceMenu from '@/components/services/ServiceMenu';
import { getMenu } from '@/lib/catalog';

export const metadata: Metadata = {
  title: 'Services and prices',
  description:
    'Haircuts, beards, colour, treatments, skin, waxing, nails and bridal for women and men, with prices and how long each takes.',
};

export default async function ServicesPage() {
  const { categories, currency, isSample } = await getMenu();
  return (
    <PageShell>
      <PageTitle title="Services and prices">
        <p>
          For women, men and children. Choose a service to see free times. A price marked &ldquo;from&rdquo; depends on
          length, thickness or design, and we confirm it before we start.
        </p>
        {isSample && <p className="mt-4 text-base">Sample menu and prices, to be replaced with the salon&rsquo;s own.</p>}
      </PageTitle>
      {categories.length > 0 ? (
        <ServiceMenu categories={categories} currency={currency} />
      ) : (
        <p className="wrap py-20 text-lg text-mute">The menu is being updated. Please call us to book.</p>
      )}
    </PageShell>
  );
}
