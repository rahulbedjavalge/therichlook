'use client';

import { useState } from 'react';
import Appointments from '@/components/admin/Appointments';
import Customers from '@/components/admin/Customers';
import Hours from '@/components/admin/Hours';
import Offers from '@/components/admin/Offers';
import Services from '@/components/admin/Services';
import { Loading, Notice, Page } from '@/components/account/ui';
import { useAdminGuard } from '@/hooks/useAuthGuard';
import { useLoad } from '@/hooks/useLoad';
import { getSettings } from '@/lib/salon';

const TABS = ['Appointments', 'Customers', 'Services', 'Offers', 'Hours and rules'] as const;

export default function AdminPage() {
  const { user } = useAdminGuard();
  const { data: settings, error, reload } = useLoad(getSettings);
  const [tab, setTab] = useState<(typeof TABS)[number]>('Appointments');

  if (!user) return <Loading />;
  if (error) return <Page title="Staff"><Notice>{error}</Notice></Page>;
  if (!settings) return <Loading />;

  return (
    <Page title="Staff">
      <nav className="flex flex-wrap gap-2" aria-label="Staff sections">
        {TABS.map((name) => (
          <button
            key={name}
            type="button"
            aria-current={name === tab ? 'page' : undefined}
            onClick={() => setTab(name)}
            className={`rounded-lg px-4 py-2 ${
              name === tab ? 'bg-gray-900 text-white' : 'bg-white border border-gray-300 hover:bg-gray-50'
            }`}
          >
            {name}
          </button>
        ))}
      </nav>
      {tab === 'Appointments' && <Appointments settings={settings} />}
      {tab === 'Customers' && <Customers settings={settings} me={user.id} />}
      {tab === 'Services' && <Services settings={settings} />}
      {tab === 'Offers' && <Offers settings={settings} />}
      {tab === 'Hours and rules' && <Hours settings={settings} onSettings={reload} />}
    </Page>
  );
}
