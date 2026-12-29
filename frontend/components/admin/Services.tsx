'use client';

import { useState } from 'react';
import { Button, Card, Field, Input, Notice, inputClass } from '@/components/account/ui';
import { useLoad } from '@/hooks/useLoad';
import { duration, money } from '@/lib/format';
import { getServices, must, type Service, type Settings } from '@/lib/salon';
import { supabase } from '@/lib/supabase';
import { number, text, useAction } from './useAction';

const toSlug = (name: string) =>
  name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `service-${Date.now()}`;

function ServiceForm({ service, currency, onDone }: {
  service?: Service;
  currency: string;
  onDone: () => void;
}) {
  const { busy, error, run } = useAction();

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const values = {
      name: text(form, 'name'),
      category: text(form, 'category'),
      description: text(form, 'description'),
      price_cents: Math.round(number(form, 'price') * 100),
      duration_min: number(form, 'duration'),
      sort_order: number(form, 'sort'),
      active: form.get('active') === 'on',
    };
    const table = supabase().from('services');
    const ok = await run(() =>
      service
        ? must(table.update(values).eq('id', service.id))
        : must(table.insert({ ...values, slug: toSlug(values.name) }))
    );
    if (ok) onDone();
  };

  return (
    <form onSubmit={save} className="space-y-4 py-4">
      <Notice>{error}</Notice>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name"><Input name="name" required maxLength={120} defaultValue={service?.name} /></Field>
        <Field label="Category"><Input name="category" defaultValue={service?.category} /></Field>
        <Field label={`Price (${currency})`}>
          <Input
            name="price" type="number" min={0} step="0.01" required
            defaultValue={service && service.price_cents / 100}
          />
        </Field>
        <Field label="Length in minutes">
          <Input name="duration" type="number" min={5} max={600} required defaultValue={service?.duration_min} />
        </Field>
      </div>
      <Field label="Description">
        <textarea name="description" rows={2} className={inputClass} defaultValue={service?.description} />
      </Field>
      <Field label="Position in the list" hint="Lower numbers come first.">
        <Input name="sort" type="number" required defaultValue={service?.sort_order ?? 0} />
      </Field>
      <label className="flex items-center gap-2">
        <input name="active" type="checkbox" defaultChecked={service?.active ?? true} />
        Customers can book this
      </label>
      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>Save</Button>
        <Button variant="secondary" onClick={onDone}>Close</Button>
      </div>
    </form>
  );
}

export default function Services({ settings }: { settings: Settings }) {
  const { data, error, reload } = useLoad(getServices);
  const [editing, setEditing] = useState('');
  const done = () => {
    setEditing('');
    reload();
  };

  return (
    <Card title="Services and prices">
      <Notice>{error}</Notice>
      <ul className="divide-y divide-gray-200">
        {data?.map((s) => (
          <li key={s.id}>
            {editing === s.id ? (
              <ServiceForm service={s} currency={settings.currency} onDone={done} />
            ) : (
              <div className="py-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-semibold">{s.name}{!s.active && ' (hidden)'}</p>
                  <p className="text-gray-600">{money(s.price_cents, settings.currency)} · {duration(s.duration_min)}</p>
                </div>
                <Button variant="secondary" onClick={() => setEditing(s.id)}>Edit</Button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {editing === 'new' ? (
        <ServiceForm currency={settings.currency} onDone={done} />
      ) : (
        <Button className="mt-4" onClick={() => setEditing('new')}>Add a service</Button>
      )}
    </Card>
  );
}
