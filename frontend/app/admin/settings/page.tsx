'use client';

import { useState } from 'react';
import { useSalon } from '@/components/admin/context';
import Switch from '@/components/motion/Switch';
import { Button, ConfirmButton, Field, Heading, Input, Notice, Panel } from '@/components/admin/ui';
import { checked, number, text, useAction } from '@/components/admin/useAction';
import { useAuth } from '@/contexts/auth';
import { useLoad } from '@/hooks/useLoad';
import { WEEKDAYS, shortDay } from '@/lib/format';
import { must } from '@/lib/salon';
import { supabase } from '@/lib/supabase';

const WEEK = [1, 2, 3, 4, 5, 6, 0];

function SalonDetails() {
  const { settings, reload } = useSalon();
  const { busy, error, saved, run } = useAction();
  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const ok = await run(() =>
      must(supabase().from('salon_settings').update({
        phone: text(form, 'phone'), email: text(form, 'email'), address: text(form, 'address'),
      }).eq('id', true))
    );
    if (ok) await reload();
  };
  return (
    <Panel title="Contact details">
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phone"><Input name="phone" type="tel" defaultValue={settings.phone} /></Field>
          <Field label="Email"><Input name="email" type="email" defaultValue={settings.email} /></Field>
        </div>
        <Field label="Address"><textarea name="address" rows={3} className="field" defaultValue={settings.address} /></Field>
        <Notice>{error}</Notice>
        {saved && <Notice tone="success">Contact details saved.</Notice>}
        <Button type="submit" busy={busy} failed={!!error}>Save details</Button>
      </form>
    </Panel>
  );
}

function OpeningHours() {
  const { hours, reload } = useSalon();
  const { busy, error, saved, run } = useAction();
  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const ok = await run(async () => {
      const week = WEEK.map((weekday) => ({
        weekday, closed: !checked(form, `open-${weekday}`), opens: text(form, `from-${weekday}`), closes: text(form, `to-${weekday}`),
      }));
      const wrong = week.find((d) => d.opens >= d.closes);
      if (wrong) throw new Error(`${WEEKDAYS[wrong.weekday]} must close after it opens.`);
      await Promise.all(week.map(({ weekday, ...day }) => must(supabase().from('business_hours').update(day).eq('weekday', weekday))));
    });
    if (ok) await reload();
  };
  return (
    <Panel title="Opening hours">
      <form onSubmit={save} className="space-y-3">
        {WEEK.map((d) => {
          const own = hours.find((h) => h.weekday === d)!;
          return (
            <div key={d} className="flex flex-wrap items-center gap-2">
              <label className="flex w-44 items-center gap-3">
                <Switch name={`open-${d}`} defaultChecked={!own.closed} /> {WEEKDAYS[d]}
              </label>
              <Input className="!w-36" type="time" required name={`from-${d}`} aria-label={`${WEEKDAYS[d]} opens`} defaultValue={own.opens.slice(0, 5)} />
              <span>to</span>
              <Input className="!w-36" type="time" required name={`to-${d}`} aria-label={`${WEEKDAYS[d]} closes`} defaultValue={own.closes.slice(0, 5)} />
            </div>
          );
        })}
        <p className="text-sm text-mute">Each person’s own working hours are on the Team page. Online booking needs both.</p>
        <Notice>{error}</Notice>
        {saved && <Notice tone="success">Opening hours saved.</Notice>}
        <Button type="submit" busy={busy} failed={!!error}>Save hours</Button>
      </form>
    </Panel>
  );
}

function ClosedDays() {
  const { closures, today, reload } = useSalon();
  const { busy, error, run } = useAction();
  const add = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const element = e.currentTarget;
    const form = new FormData(element);
    if (await run(() => must(supabase().from('closures').upsert({ day: text(form, 'day'), reason: text(form, 'reason') })))) {
      element.reset();
      await reload();
    }
  };
  return (
    <Panel title="Closed days">
      <ul className="mb-4 divide-y divide-line">
        {closures.filter((c) => c.day >= today).map((c) => (
          <li key={c.day} className="flex items-center justify-between gap-4 py-2">
            <span>{shortDay(c.day)}{c.reason && `, ${c.reason}`}</span>
            <Button
              variant="secondary" disabled={busy}
              onClick={async () => {
                if (await run(() => must(supabase().from('closures').delete().eq('day', c.day)))) await reload();
              }}
            >
              Open again
            </Button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="grid items-end gap-4 sm:grid-cols-[auto_1fr_auto]">
        <Field label="Closed on"><Input name="day" type="date" min={today} required /></Field>
        <Field label="Reason (customers see it)"><Input name="reason" /></Field>
        <Button type="submit" busy={busy} failed={!!error}>Close this day</Button>
      </form>
      <Notice>{error}</Notice>
      <p className="mt-3 text-sm text-mute">Appointments already booked on that day stay, so call those clients.</p>
    </Panel>
  );
}

function BookingRules() {
  const { settings, reload } = useSalon();
  const { busy, error, saved, run } = useAction();
  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const ok = await run(() =>
      must(supabase().from('salon_settings').update({
        slot_step_min: number(form, 'step'), min_notice_min: Math.round(number(form, 'notice') * 60),
        max_days_ahead: number(form, 'ahead'), cancel_notice_hours: number(form, 'cancel'),
        policy: text(form, 'policy'), reminder_text: text(form, 'reminder'),
        currency: text(form, 'currency').toUpperCase(), timezone: text(form, 'timezone'),
      }).eq('id', true))
    );
    if (ok) await reload();
  };
  return (
    <Panel title="Booking rules">
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Minutes between start times"><Input name="step" type="number" min={5} max={240} required defaultValue={settings.slot_step_min} /></Field>
          <Field label="Book at least this many hours ahead"><Input name="notice" type="number" min={0} step="0.25" required defaultValue={settings.min_notice_min / 60} /></Field>
          <Field label="Book at most this many days ahead"><Input name="ahead" type="number" min={1} max={365} required defaultValue={settings.max_days_ahead} /></Field>
          <Field label="Change or cancel until this many hours before"><Input name="cancel" type="number" min={0} max={336} required defaultValue={settings.cancel_notice_hours} /></Field>
          <Field label="Currency" hint="Three letters, such as EUR."><Input name="currency" pattern="[A-Za-z]{3}" required defaultValue={settings.currency} /></Field>
          <Field label="Time zone" hint="Such as Europe/Berlin."><Input name="timezone" required defaultValue={settings.timezone} /></Field>
        </div>
        <Field label="Cancellation policy" hint="Shown before a customer confirms a booking.">
          <textarea name="policy" rows={3} className="field" defaultValue={settings.policy} />
        </Field>
        <Field label="Reminder message" hint="{name}, {day} and {time} are filled in for you.">
          <textarea name="reminder" rows={3} required className="field" defaultValue={settings.reminder_text} />
        </Field>
        <Notice>{error}</Notice>
        {saved && <Notice tone="success">Booking rules saved.</Notice>}
        <Button type="submit" busy={busy} failed={!!error}>Save rules</Button>
      </form>
    </Panel>
  );
}

interface Account {
  id: string;
  full_name: string;
  email: string;
  role: 'user' | 'admin';
}

function Access() {
  const { user } = useAuth();
  const { busy, error, run } = useAction();
  const [found, setFound] = useState<Account | null | undefined>(undefined);
  const admins = useLoad(() =>
    must<Account[]>(supabase().from('profiles').select('id, full_name, email, role').eq('role', 'admin').order('created_at'))
  );
  const setRole = async (id: string, role: Account['role']) => {
    if (await run(() => must(supabase().rpc('admin_set_user_role', { p_user: id, p_role: role })))) {
      setFound(undefined);
      await admins.reload();
    }
  };
  const find = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const email = text(new FormData(e.currentTarget), 'email').toLowerCase();
    run(async () => {
      setFound(await must<Account | null>(
        supabase().from('profiles').select('id, full_name, email, role').eq('email', email).maybeSingle()
      ));
    });
  };
  return (
    <Panel title="Who can use this admin side">
      <ul className="mb-4 divide-y divide-line">
        {admins.data?.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center justify-between gap-4 py-2">
            <span>{a.full_name || a.email}<span className="block text-sm text-mute">{a.email}</span></span>
            {a.id === user?.id ? <span className="tag">You</span> : (
              <ConfirmButton question="Remove their access?" yes="Remove" disabled={busy} onConfirm={() => setRole(a.id, 'user')}>Remove</ConfirmButton>
            )}
          </li>
        ))}
      </ul>
      <form onSubmit={find} className="flex flex-wrap items-end gap-3">
        <div className="min-w-[14rem] flex-1"><Field label="Give someone access" hint="They need an account on the website first."><Input name="email" type="email" required /></Field></div>
        <Button type="submit" variant="secondary" busy={busy} failed={!!error}>Find</Button>
      </form>
      <Notice>{error || admins.error}</Notice>
      {found === null && <div className="mt-3"><Notice tone="success">Nobody has an account with that email.</Notice></div>}
      {found && found.role === 'admin' && <div className="mt-3"><Notice tone="success">{found.email} already has access.</Notice></div>}
      {found && found.role === 'user' && (
        <div className="notice mt-3 space-y-3">
          <p>{found.full_name || found.email} would see everything here, including clients, prices and reports.</p>
          <Button disabled={busy} onClick={() => setRole(found.id, 'admin')}>Give access</Button>
        </div>
      )}
    </Panel>
  );
}

export default function SettingsPage() {
  return (
    <>
      <Heading title="Settings" />
      <div className="grid items-start gap-6 2xl:grid-cols-2">
        <SalonDetails />
        <OpeningHours />
        <ClosedDays />
        <BookingRules />
        <Access />
      </div>
    </>
  );
}
