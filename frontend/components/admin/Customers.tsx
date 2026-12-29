'use client';

import { useState } from 'react';
import { Button, Card, Field, Input, Notice } from '@/components/account/ui';
import { useLoad } from '@/hooks/useLoad';
import { dateIn } from '@/lib/format';
import { searchCustomers, setUserRole, type Customer, type Settings } from '@/lib/salon';
import { useAction } from './useAction';

export default function Customers({ settings, me }: { settings: Settings; me: string }) {
  const [draft, setDraft] = useState('');
  const [search, setSearch] = useState('');
  const [asking, setAsking] = useState('');
  const { data, error, reload } = useLoad(() => searchCustomers(search), search);
  const action = useAction();

  const changeRole = async (customer: Customer) => {
    const role = customer.role === 'admin' ? 'user' : 'admin';
    if (await action.run(() => setUserRole(customer.id, role))) await reload();
    setAsking('');
  };

  return (
    <Card title="Customers and staff">
      <form
        className="flex items-end gap-2 mb-4"
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(draft);
        }}
      >
        <div className="flex-1">
          <Field label="Name, email or phone">
            <Input type="search" value={draft} onChange={(e) => setDraft(e.target.value)} />
          </Field>
        </div>
        <Button type="submit" variant="secondary">Search</Button>
      </form>
      <Notice>{error || action.error}</Notice>
      {data?.length === 0 && <p className="text-gray-600">Nobody found.</p>}
      <ul className="divide-y divide-gray-200">
        {data?.map((c) => (
          <li key={c.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-semibold">
                {c.full_name || c.email}
                {c.role === 'admin' && <span className="ml-2 text-sm font-normal text-amber-800">Staff</span>}
              </p>
              <p className="text-gray-600">{[c.phone, c.email].filter(Boolean).join(' · ')}</p>
              <p className="text-sm text-gray-600">Joined {dateIn(c.created_at, settings.timezone)}</p>
            </div>
            {c.id !== me && (asking === c.id ? (
              <div className="flex flex-wrap items-center gap-2">
                <span>
                  {c.role === 'admin'
                    ? 'Remove staff access?'
                    : 'Staff can see every customer and change prices. Give access?'}
                </span>
                <Button variant="danger" disabled={action.busy} onClick={() => changeRole(c)}>Yes</Button>
                <Button variant="secondary" onClick={() => setAsking('')}>No</Button>
              </div>
            ) : (
              <Button variant="secondary" onClick={() => setAsking(c.id)}>
                {c.role === 'admin' ? 'Remove staff access' : 'Make staff'}
              </Button>
            ))}
          </li>
        ))}
      </ul>
      {data?.length === 100 && <p className="text-gray-600">Showing the newest 100. Search to find others.</p>}
    </Card>
  );
}
