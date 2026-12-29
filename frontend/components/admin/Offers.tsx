'use client';

import { Button, Card, Field, Input, Notice } from '@/components/account/ui';
import { useLoad } from '@/hooks/useLoad';
import { dayIn } from '@/lib/format';
import { getOffers, must, type Settings } from '@/lib/salon';
import { supabase } from '@/lib/supabase';
import { number, text, useAction } from './useAction';

export default function Offers({ settings }: { settings: Settings }) {
  const { data, error, reload } = useLoad(getOffers);
  const action = useAction();
  const today = dayIn(new Date(), settings.timezone);

  const add = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const element = e.currentTarget;
    const form = new FormData(element);
    const ok = await action.run(() =>
      must(supabase().from('offers').insert({
        title: text(form, 'title'),
        description: text(form, 'description'),
        discount_percent: number(form, 'discount'),
        starts_on: text(form, 'starts'),
        ends_on: text(form, 'ends'),
      }))
    );
    if (ok) {
      element.reset();
      await reload();
    }
  };

  const toggle = async (id: string, active: boolean) => {
    if (await action.run(() => must(supabase().from('offers').update({ active }).eq('id', id)))) await reload();
  };

  return (
    <>
      <Notice>{error || action.error}</Notice>
      <Card title="Offers">
        <p className="text-gray-600">
          An offer lowers the price of every service on its days. If several overlap, the biggest discount counts.
        </p>
        <ul className="divide-y divide-gray-200">
          {data?.map((o) => (
            <li key={o.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-semibold">{o.title}, {o.discount_percent}% off</p>
                <p className="text-gray-600">
                  {o.starts_on} to {o.ends_on}
                  {!o.active ? ' (switched off)' : o.ends_on < today ? ' (ended)' : ''}
                </p>
              </div>
              <Button variant="secondary" disabled={action.busy} onClick={() => toggle(o.id, !o.active)}>
                {o.active ? 'Switch off' : 'Switch on'}
              </Button>
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Add an offer">
        <form onSubmit={add} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title"><Input name="title" required maxLength={120} /></Field>
            <Field label="Discount in percent"><Input name="discount" type="number" min={1} max={100} required /></Field>
            <Field label="First day"><Input name="starts" type="date" required defaultValue={today} /></Field>
            <Field label="Last day"><Input name="ends" type="date" required min={today} /></Field>
          </div>
          <Field label="Description"><Input name="description" /></Field>
          <Button type="submit" disabled={action.busy}>Add offer</Button>
        </form>
      </Card>
    </>
  );
}
