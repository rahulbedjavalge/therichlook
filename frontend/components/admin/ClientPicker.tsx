'use client';

import { useEffect, useState } from 'react';
import { must } from '@/lib/salon';
import { searchClients, type Client } from '@/lib/admin';
import { supabase } from '@/lib/supabase';
import { Button, Field, Input, Notice } from './ui';
import { useAction } from './useAction';

/** Finds a client, adds a new one, or leaves the visit to a walk-in (null). */
export default function ClientPicker({ client, onChange }: {
  client: (Client & { alerts?: string }) | null;
  onChange: (client: (Client & { alerts?: string }) | null) => void;
}) {
  const [search, setSearch] = useState('');
  const [found, setFound] = useState<(Client & { alerts?: string })[]>([]);
  const [adding, setAdding] = useState(false);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const { busy, error, run } = useAction();

  useEffect(() => {
    if (!search.trim()) {
      setFound([]);
      return;
    }
    let current = true;
    const timer = setTimeout(() => {
      searchClients(search)
        .then((clients) => current && setFound(clients.slice(0, 6)))
        .catch(() => current && setFound([]));
    }, 250);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [search]);

  if (client) {
    return (
      <div>
        <span className="label">Client</span>
        <div className="flex flex-wrap items-center justify-between gap-3 border border-line p-4">
          <div>
            <p className="font-medium">{client.full_name || client.email || 'No name'}</p>
            <p className="text-sm text-mute">{[client.phone, client.email].filter(Boolean).join(' · ')}</p>
          </div>
          <Button variant="secondary" onClick={() => onChange(null)}>Change</Button>
        </div>
        {client.alerts && <div className="mt-2"><Notice>Careful: {client.alerts}</Notice></div>}
      </div>
    );
  }

  const add = () =>
    run(async () => {
      const added = await must<Client>(
        supabase().from('clients')
          .insert({ full_name: search.trim(), phone: phone.trim(), email: email.trim() })
          .select('id, full_name, email, phone').single()
      );
      setAdding(false);
      onChange(added);
    });

  return (
    <div className="space-y-3">
      <Field label="Client" hint="Leave empty for a walk-in.">
        <Input
          type="search"
          placeholder="Name, phone or email"
          value={search}
          maxLength={120}
          onChange={(e) => setSearch(e.target.value)}
        />
      </Field>
      {found.length > 0 && !adding && (
        <ul className="divide-y divide-line border border-line">
          {found.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => onChange({ id: c.id, full_name: c.full_name, phone: c.phone, email: c.email, alerts: c.alerts })}
                className="w-full px-4 py-2 text-left hover:bg-powder-light"
              >
                <span className="block font-medium">{c.full_name || c.email}</span>
                <span className="block text-sm text-mute">{[c.phone, c.email].filter(Boolean).join(' · ')}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {search.trim() && !adding && (
        <Button variant="secondary" onClick={() => setAdding(true)}>Add “{search.trim()}” as a new client</Button>
      )}
      {adding && (
        <div className="space-y-3 border border-line p-4">
          <p className="font-medium">New client: {search.trim()}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Phone"><Input type="tel" maxLength={40} value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
            <Field label="Email"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          </div>
          <Notice>{error}</Notice>
          <div className="flex gap-2">
            <Button disabled={busy || !search.trim()} onClick={add}>Add client</Button>
            <Button variant="secondary" onClick={() => setAdding(false)}>Back</Button>
          </div>
        </div>
      )}
    </div>
  );
}
