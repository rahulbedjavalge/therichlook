'use client';

import { useState } from 'react';
import { useSalon } from '@/components/admin/context';
import { Button, Check, ConfirmButton, Empty, Field, Heading, ImageField, Input, Modal, Notice, Panel } from '@/components/admin/ui';
import { cents, checked, number, text, useAction } from '@/components/admin/useAction';
import { duration } from '@/lib/format';
import { must, type Category, type Service } from '@/lib/salon';
import { slugFor } from '@/lib/slug';
import { supabase } from '@/lib/supabase';

const AUDIENCE = { everyone: 'Everyone', women: 'Women', men: 'Men' };
const nextOrder = (rows: { sort_order: number }[]) => Math.max(0, ...rows.map((r) => r.sort_order)) + 10;

function ServiceDialog({ service, onClose }: { service?: Service; onClose: () => void }) {
  const { services, categories, staff, staffServices, settings, reload } = useSalon();
  const { busy, error, run } = useAction();

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const values = {
      name: text(form, 'name'),
      category_slug: text(form, 'category'),
      audience: text(form, 'audience'),
      description: text(form, 'description'),
      price_cents: cents(form, 'price'),
      price_from: checked(form, 'price_from'),
      duration_min: number(form, 'duration'),
      buffer_min: number(form, 'buffer'),
      image_url: text(form, 'image'),
      active: checked(form, 'active'),
      sort_order: number(form, 'sort'),
    };
    const who = form.getAll('staff').map(String);
    const ok = await run(async () => {
      const { id } = await must<{ id: string }>(
        service
          ? supabase().from('services').update(values).eq('id', service.id).select('id').single()
          : supabase().from('services')
              .insert({ ...values, slug: slugFor(values.name, services.map((s) => s.slug)) }).select('id').single()
      );
      const had = staffServices.filter((x) => x.service_id === id).map((x) => x.staff_id);
      const added = who.filter((m) => !had.includes(m));
      const removed = had.filter((m) => !who.includes(m));
      if (added.length) {
        await must(supabase().from('staff_services').insert(added.map((staff_id) => ({ staff_id, service_id: id }))));
      }
      if (removed.length) {
        await must(supabase().from('staff_services').delete().eq('service_id', id).in('staff_id', removed));
      }
    });
    if (ok) {
      await reload();
      onClose();
    }
  };

  const remove = async () => {
    if (await run(() => must(supabase().from('services').delete().eq('id', service!.id)))) {
      await reload();
      onClose();
    }
  };

  return (
    <Modal title={service ? 'Edit service' : 'New service'} onClose={onClose}>
      <form onSubmit={save} className="space-y-5">
        <Field label="Name"><Input name="name" required maxLength={120} defaultValue={service?.name} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Category" hint={categories.length ? undefined : 'Add a category first.'}>
            <select name="category" required className="field" defaultValue={service?.category_slug ?? ''}>
              <option value="">Choose one</option>
              {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="For">
            <select name="audience" className="field" defaultValue={service?.audience ?? 'everyone'}>
              {Object.entries(AUDIENCE).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </Field>
          <Field label={`Price (${settings.currency})`}>
            <Input name="price" type="number" min={0} step="0.01" required defaultValue={service && service.price_cents / 100} />
          </Field>
          <Field label="Length in minutes">
            <Input name="duration" type="number" min={5} max={600} required defaultValue={service?.duration_min ?? 60} />
          </Field>
          <Field label="Clean-up minutes" hint="Kept free after the visit.">
            <Input name="buffer" type="number" min={0} max={240} required defaultValue={service?.buffer_min ?? 0} />
          </Field>
          <Field label="Position in the list" hint="Lower comes first.">
            <Input name="sort" type="number" required defaultValue={service?.sort_order ?? nextOrder(services)} />
          </Field>
        </div>
        <Check name="price_from" label="Show as “from” this price" defaultChecked={service?.price_from} />
        <Field label="Description">
          <textarea name="description" className="field" rows={3} defaultValue={service?.description} />
        </Field>
        <ImageField name="image" label="Photo" value={service?.image_url} />
        <fieldset>
          <legend className="label">Who does this</legend>
          {staff.filter((m) => m.active).map((m) => (
            <Check
              key={m.id} name="staff" value={m.id} label={m.name}
              defaultChecked={!service || staffServices.some((x) => x.staff_id === m.id && x.service_id === service.id)}
            />
          ))}
          {staff.length === 0 && <p className="text-mute">Add your team first, then choose here.</p>}
        </fieldset>
        <Check
          name="active" label="On the website" hint="Switch off to hide it without losing it."
          defaultChecked={service?.active ?? true}
        />
        <Notice>{error}</Notice>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" busy={busy} failed={!!error}>Save</Button>
          {service && (
            <ConfirmButton question="Delete this service? Past visits keep its name and price." yes="Delete" disabled={busy} onConfirm={remove}>
              Delete
            </ConfirmButton>
          )}
        </div>
      </form>
    </Modal>
  );
}

function CategoryDialog({ category, onClose }: { category?: Category; onClose: () => void }) {
  const { categories, services, reload } = useSalon();
  const { busy, error, run } = useAction();
  const count = services.filter((s) => s.category_slug === category?.slug).length;

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const values = {
      name: text(form, 'name'), intro: text(form, 'intro'), image_url: text(form, 'image'),
      sort_order: number(form, 'sort'), active: checked(form, 'active'),
    };
    const ok = await run(() =>
      must(
        category
          ? supabase().from('service_categories').update(values).eq('slug', category.slug)
          : supabase().from('service_categories')
              .insert({ ...values, slug: slugFor(values.name, categories.map((c) => c.slug)) })
      )
    );
    if (ok) {
      await reload();
      onClose();
    }
  };

  return (
    <Modal title={category ? 'Edit category' : 'New category'} onClose={onClose}>
      <form onSubmit={save} className="space-y-5">
        <Field label="Name"><Input name="name" required maxLength={80} defaultValue={category?.name} /></Field>
        <Field label="Introduction"><textarea name="intro" className="field" rows={3} defaultValue={category?.intro} /></Field>
        <ImageField name="image" label="Photo" value={category?.image_url} />
        <Field label="Position in the list" hint="Lower comes first.">
          <Input name="sort" type="number" required defaultValue={category?.sort_order ?? nextOrder(categories)} />
        </Field>
        <Check name="active" label="On the website" hint="Switching this off hides its services too." defaultChecked={category?.active ?? true} />
        <Notice>{error}</Notice>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" busy={busy} failed={!!error}>Save</Button>
          {category && (
            <ConfirmButton
              question={count ? `Delete it? Its ${count} services leave the website until you give them another category.` : 'Delete this category?'}
              yes="Delete"
              disabled={busy}
              onConfirm={async () => {
                if (await run(() => must(supabase().from('service_categories').delete().eq('slug', category.slug)))) {
                  await reload();
                  onClose();
                }
              }}
            >
              Delete
            </ConfirmButton>
          )}
        </div>
      </form>
    </Modal>
  );
}

export default function ServicesPage() {
  const { services, categories, staffServices, staff, price } = useSalon();
  const [service, setService] = useState<Service | 'new' | null>(null);
  const [category, setCategory] = useState<Category | 'new' | null>(null);
  const [search, setSearch] = useState('');
  const active = new Set(staff.filter((m) => m.active).map((m) => m.id));
  const shown = services.filter((s) => s.name.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <>
      <Heading title="Services">
        <Button variant="secondary" onClick={() => setCategory('new')}>New category</Button>
        <Button onClick={() => setService('new')}>New service</Button>
      </Heading>
      <Input type="search" aria-label="Find a service" placeholder="Find a service" className="max-w-sm" value={search} onChange={(e) => setSearch(e.target.value)} />

      {[...categories, null].map((c) => {
        const inside = shown.filter((s) => s.category_slug === (c?.slug ?? null));
        if (!inside.length && (!c || search)) return null;
        return (
          <Panel
            key={c?.slug ?? 'none'}
            title={c ? `${c.name}${c.active ? '' : ' (hidden)'}` : 'Without a category'}
            action={c && <Button variant="secondary" onClick={() => setCategory(c)}>Edit category</Button>}
          >
            {inside.length === 0 && <Empty>No services in this category yet.</Empty>}
            <ul className="divide-y divide-line">
              {inside.map((s) => (
                <li key={s.id}>
                  <button type="button" onClick={() => setService(s)} className="flex w-full flex-wrap items-center justify-between gap-x-6 gap-y-1 px-2 py-3 text-left hover:bg-powder-light">
                    <span>
                      <span className="font-medium">{s.name}</span>
                      <span className="block text-sm text-mute">
                        {duration(s.duration_min)}
                        {s.buffer_min > 0 && `, then ${s.buffer_min} min clean-up`}
                        {s.audience !== 'everyone' && `, ${AUDIENCE[s.audience].toLowerCase()}`}
                      </span>
                      {s.active && !c?.active && (
                        <span className="block text-sm text-lacquer">Not on the website, because {c ? 'this category is hidden' : 'it has no category'}</span>
                      )}
                      {s.active && c?.active && !staffServices.some((x) => x.service_id === s.id && active.has(x.staff_id)) && (
                        <span className="block text-sm text-lacquer">Nobody does this yet, so it can’t be booked online</span>
                      )}
                    </span>
                    <span className="flex items-center gap-3">
                      {!s.active && <span className="tag">Hidden</span>}
                      <span className="font-display text-xl">{s.price_from && 'from '}{price(s.price_cents)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </Panel>
        );
      })}

      {service && <ServiceDialog service={service === 'new' ? undefined : service} onClose={() => setService(null)} />}
      {category && <CategoryDialog category={category === 'new' ? undefined : category} onClose={() => setCategory(null)} />}
    </>
  );
}
