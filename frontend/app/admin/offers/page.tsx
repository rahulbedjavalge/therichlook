'use client';

import { useState } from 'react';
import { useSalon } from '@/components/admin/context';
import { Button, Check, ConfirmButton, Empty, Field, Heading, Input, Modal, Notice, Panel } from '@/components/admin/ui';
import { checked, number, text, useAction } from '@/components/admin/useAction';
import { useLoad } from '@/hooks/useLoad';
import { getOffers, type Offer } from '@/lib/admin';
import { shortDay } from '@/lib/format';
import { must } from '@/lib/salon';
import { supabase } from '@/lib/supabase';

function OfferDialog({ offer, onClose, onSaved }: { offer?: Offer; onClose: () => void; onSaved: () => void }) {
  const { categories, today } = useSalon();
  const { busy, error, run } = useAction();
  const finish = (ok: boolean) => {
    if (!ok) return;
    onSaved();
    onClose();
  };

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const values = {
      title: text(form, 'title'), description: text(form, 'description'), discount_percent: number(form, 'discount'),
      category_slug: text(form, 'category') || null, starts_on: text(form, 'starts'), ends_on: text(form, 'ends'),
      active: checked(form, 'active'),
    };
    finish(await run(async () => {
      if (values.ends_on < values.starts_on) throw new Error('The last day must not be before the first.');
      await must(offer
        ? supabase().from('offers').update(values).eq('id', offer.id)
        : supabase().from('offers').insert(values));
    }));
  };

  return (
    <Modal title={offer ? 'Edit offer' : 'New offer'} onClose={onClose}>
      <form onSubmit={save} className="space-y-5">
        <Field label="Title"><Input name="title" required maxLength={120} defaultValue={offer?.title} /></Field>
        <Field label="Description"><Input name="description" defaultValue={offer?.description} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Discount in percent"><Input name="discount" type="number" min={1} max={100} required defaultValue={offer?.discount_percent} /></Field>
          <Field label="On">
            <select name="category" className="field" defaultValue={offer?.category_slug ?? ''}>
              <option value="">All services</option>
              {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="First day"><Input name="starts" type="date" required defaultValue={offer?.starts_on ?? today} /></Field>
          <Field label="Last day"><Input name="ends" type="date" required defaultValue={offer?.ends_on} /></Field>
        </div>
        <Check name="active" label="Switched on" defaultChecked={offer?.active ?? true} />
        <Notice>{error}</Notice>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" busy={busy} failed={!!error}>Save</Button>
          {offer && (
            <ConfirmButton
              question="Delete this offer?" yes="Delete" disabled={busy}
              onConfirm={async () => finish(await run(() => must(supabase().from('offers').delete().eq('id', offer.id))))}
            >
              Delete
            </ConfirmButton>
          )}
        </div>
      </form>
    </Modal>
  );
}

export default function OffersPage() {
  const { categories, today } = useSalon();
  const { data, error, reload } = useLoad(getOffers);
  const [open, setOpen] = useState<Offer | 'new' | null>(null);
  const state = (o: Offer) =>
    !o.active ? 'Off' : o.ends_on < today ? 'Ended' : o.starts_on > today ? 'Coming up' : 'Running';

  return (
    <>
      <Heading title="Offers"><Button onClick={() => setOpen('new')}>New offer</Button></Heading>
      <p className="max-w-2xl text-mute">
        An offer lowers the price online for visits on its days. If two overlap, the bigger discount counts.
      </p>
      <Notice>{error}</Notice>
      <Panel>
        {data?.length === 0 && <Empty>No offers yet.</Empty>}
        <ul className="divide-y divide-line">
          {data?.map((o) => (
            <li key={o.id}>
              <button type="button" onClick={() => setOpen(o)} className="flex w-full flex-wrap items-center justify-between gap-4 px-2 py-3 text-left hover:bg-powder-light">
                <span>
                  <span className="block font-medium">{o.title}, {o.discount_percent}% off</span>
                  <span className="block text-mute">
                    {categories.find((c) => c.slug === o.category_slug)?.name ?? 'All services'}, {shortDay(o.starts_on)} to {shortDay(o.ends_on)}
                  </span>
                </span>
                <span className="tag">{state(o)}</span>
              </button>
            </li>
          ))}
        </ul>
      </Panel>
      {open && <OfferDialog offer={open === 'new' ? undefined : open} onClose={() => setOpen(null)} onSaved={reload} />}
    </>
  );
}
