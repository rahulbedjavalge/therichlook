'use client';

import { useState } from 'react';
import { useSalon } from '@/components/admin/context';
import Switch from '@/components/motion/Switch';
import { Button, Check, ConfirmButton, Empty, Field, Heading, ImageField, Input, Modal, Notice, Panel } from '@/components/admin/ui';
import { checked, number, text, useAction } from '@/components/admin/useAction';
import { useLoad } from '@/hooks/useLoad';
import { WEEKDAYS } from '@/lib/format';
import { must, type StaffMember } from '@/lib/salon';
import { supabase } from '@/lib/supabase';

// Weeks start on Monday here.
const WEEK = [1, 2, 3, 4, 5, 6, 0];
const COLORS = ['#b3123a', '#3f6b63', '#8a5a1f', '#4a5a94', '#7a3f7d', '#4d6b2f', '#a14a2a', '#2f6d8a'];

function MemberDialog({ member, commission, onClose, onSaved }: {
  member?: StaffMember;
  commission: number;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const { staff, services, categories, staffServices, staffHours, hours } = useSalon();
  const { busy, error, run } = useAction();
  const mine = staffHours.filter((h) => h.staff_id === member?.id);

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const values = {
      name: text(form, 'name'), title: text(form, 'title'), bio: text(form, 'bio'), photo_url: text(form, 'photo'),
      color: text(form, 'color'), online: checked(form, 'online'), on_site: checked(form, 'on_site'), active: checked(form, 'active'),
      sort_order: number(form, 'sort'),
    };
    const does = form.getAll('service').map(String);
    const ok = await run(async () => {
      const week = WEEK.filter((d) => checked(form, `on-${d}`)).map((weekday) => ({
        weekday, starts: text(form, `from-${weekday}`), ends: text(form, `to-${weekday}`),
      }));
      const wrong = week.find((d) => d.starts >= d.ends);
      if (wrong) throw new Error(`${WEEKDAYS[wrong.weekday]} must end after it starts.`);

      const { id } = await must<{ id: string }>(
        member
          ? supabase().from('staff_members').update(values).eq('id', member.id).select('id').single()
          : supabase().from('staff_members').insert(values).select('id').single()
      );
      const had = staffServices.filter((x) => x.staff_id === id).map((x) => x.service_id);
      const added = does.filter((s) => !had.includes(s));
      const removed = had.filter((s) => !does.includes(s));
      const off = mine.map((h) => h.weekday).filter((d) => !week.some((w) => w.weekday === d));
      const db = supabase();
      if (week.length) await must(db.from('staff_hours').upsert(week.map((d) => ({ ...d, staff_id: id }))));
      if (off.length) await must(db.from('staff_hours').delete().eq('staff_id', id).in('weekday', off));
      if (added.length) await must(db.from('staff_services').insert(added.map((service_id) => ({ staff_id: id, service_id }))));
      if (removed.length) await must(db.from('staff_services').delete().eq('staff_id', id).in('service_id', removed));
      await must(db.from('staff_pay').upsert({ staff_id: id, commission_percent: number(form, 'commission') }));
    });
    if (ok) {
      await onSaved();
      onClose();
    }
  };

  return (
    <Modal title={member ? member.name : 'New team member'} onClose={onClose}>
      <form onSubmit={save} className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name"><Input name="name" required maxLength={80} defaultValue={member?.name} /></Field>
          <Field label="Role"><Input name="title" placeholder="Senior stylist" defaultValue={member?.title} /></Field>
          <Field label="Commission in percent" hint="On services after discount, for your reports.">
            <Input name="commission" type="number" min={0} max={100} step="0.01" required defaultValue={commission} />
          </Field>
          <Field label="Position in the list" hint="Lower comes first.">
            <Input name="sort" type="number" required defaultValue={member?.sort_order ?? Math.max(0, ...staff.map((m) => m.sort_order)) + 10} />
          </Field>
        </div>
        <fieldset>
          <legend className="label">Calendar colour</legend>
          <div className="flex flex-wrap gap-2">
            {[...new Set([member?.color, ...COLORS])].filter((c): c is string => !!c).map((c, i) => (
              <label key={c} className="cursor-pointer">
                <input
                  type="radio" name="color" value={c} className="peer sr-only" aria-label={`Colour ${i + 1}`}
                  defaultChecked={c === (member?.color ?? COLORS[staff.length % COLORS.length])}
                />
                <span className="block h-10 w-10 border-4 border-white outline outline-1 outline-line peer-checked:outline-2 peer-checked:outline-plum peer-focus-visible:outline-lacquer" style={{ backgroundColor: c }} />
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="label">Working hours</legend>
          {WEEK.map((d) => {
            const own = mine.find((h) => h.weekday === d);
            const salon = hours.find((h) => h.weekday === d)!;
            return (
              <div key={d} className="flex flex-wrap items-center gap-2">
                <label className="flex w-44 items-center gap-3">
                  <Switch name={`on-${d}`} defaultChecked={member ? !!own : !salon.closed} />
                  {WEEKDAYS[d]}
                </label>
                <Input type="time" required className="!w-36" name={`from-${d}`} aria-label={`${WEEKDAYS[d]} starts`} defaultValue={(own?.starts ?? salon.opens).slice(0, 5)} />
                <span>to</span>
                <Input type="time" required className="!w-36" name={`to-${d}`} aria-label={`${WEEKDAYS[d]} ends`} defaultValue={(own?.ends ?? salon.closes).slice(0, 5)} />
              </div>
            );
          })}
        </fieldset>
        <fieldset>
          <legend className="label">Services</legend>
          {[...categories, null].map((c) => {
            const inside = services.filter((s) => s.category_slug === (c?.slug ?? null));
            return inside.length > 0 && (
              <div key={c?.slug ?? 'none'} className="mb-3">
                <p className="text-sm text-mute">{c?.name ?? 'Other'}</p>
                <div className="grid sm:grid-cols-2">
                  {inside.map((s) => (
                    <Check
                      key={s.id} name="service" value={s.id} label={s.name}
                      defaultChecked={!member || staffServices.some((x) => x.staff_id === member.id && x.service_id === s.id)}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </fieldset>
        <Field label="About"><textarea name="bio" rows={3} className="field" defaultValue={member?.bio} /></Field>
        <ImageField name="photo" label="Photo" value={member?.photo_url} />
        <Check name="online" label="Customers can book them online" defaultChecked={member?.online ?? true} />
        <Check name="on_site" label="Shown on the About page" defaultChecked={member?.on_site ?? true} />
        <Check name="active" label="Works here now" hint="Switch off when someone leaves. Their past visits stay." defaultChecked={member?.active ?? true} />
        <Notice>{error}</Notice>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" busy={busy} failed={!!error}>Save</Button>
          {member && (
            <ConfirmButton
              question="Delete for good? Their visits and sales will show nobody’s name."
              yes="Delete"
              disabled={busy}
              onConfirm={async () => {
                if (await run(() => must(supabase().from('staff_members').delete().eq('id', member.id)))) {
                  await onSaved();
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

export default function TeamPage() {
  const { staff, staffHours, staffServices, services, reload } = useSalon();
  const [open, setOpen] = useState<StaffMember | 'new' | null>(null);
  const pay = useLoad(() =>
    must<{ staff_id: string; commission_percent: number }[]>(supabase().from('staff_pay').select('*'))
  );
  const commissionOf = (id: string) => Number(pay.data?.find((p) => p.staff_id === id)?.commission_percent ?? 0);

  return (
    <>
      <Heading title="Team">
        <Button disabled={!pay.data} onClick={() => setOpen('new')}>New team member</Button>
      </Heading>
      <Notice>{pay.error}</Notice>
      <Panel>
        {staff.length === 0 && <Empty>Add the first person, yourself included. Bookings need someone to do them.</Empty>}
        <ul className="divide-y divide-line">
          {staff.map((m) => {
            const days = WEEK.filter((d) => staffHours.some((h) => h.staff_id === m.id && h.weekday === d));
            return (
              <li key={m.id}>
                <button type="button" disabled={!pay.data} onClick={() => setOpen(m)} className="flex w-full items-center gap-4 px-2 py-4 text-left hover:bg-powder-light">
                  {m.photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.photo_url} alt="" className="h-14 w-14 object-cover" />
                  ) : (
                    <span aria-hidden className="flex h-14 w-14 shrink-0 items-center justify-center font-display text-2xl text-white" style={{ backgroundColor: m.color }}>
                      {m.name.charAt(0)}
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{m.name}</span>
                    <span className="block text-mute">{m.title}</span>
                    <span className="block text-sm text-mute">
                      {days.length ? days.map((d) => WEEKDAYS[d].slice(0, 3)).join(', ') : 'No working days'},{' '}
                      {staffServices.filter((x) => x.staff_id === m.id).length} of {services.length} services
                    </span>
                  </span>
                  {!m.active ? <span className="tag">Left</span> : !m.online && <span className="tag">Not online</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </Panel>
      {open && (
        <MemberDialog
          member={open === 'new' ? undefined : open}
          commission={open === 'new' ? 0 : commissionOf(open.id)}
          onClose={() => setOpen(null)}
          onSaved={async () => {
            await Promise.all([reload(), pay.reload()]);
          }}
        />
      )}
    </>
  );
}
