'use client';

import { Button, Card, Field, Input, Notice } from '@/components/account/ui';
import { useLoad } from '@/hooks/useLoad';
import { WEEKDAYS, dayIn } from '@/lib/format';
import { getClosures, getHours, must, type Settings } from '@/lib/salon';
import { supabase } from '@/lib/supabase';
import { number, text, useAction } from './useAction';

function WeeklyHours() {
  const { data, error, reload } = useLoad(getHours);
  const { busy, error: saveError, saved, run } = useAction();

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    await run(() =>
      Promise.all(
        WEEKDAYS.map((_, weekday) =>
          must(
            supabase().from('business_hours').update({
              closed: form.get(`open-${weekday}`) !== 'on',
              opens: text(form, `from-${weekday}`),
              closes: text(form, `to-${weekday}`),
            }).eq('weekday', weekday)
          )
        )
      )
    );
    await reload();
  };

  return (
    <Card title="Opening hours">
      <Notice>{error || saveError}</Notice>
      {data && (
        <form onSubmit={save} className="space-y-3">
          {/* Weeks start on Monday here. */}
          {[1, 2, 3, 4, 5, 6, 0].map((weekday) => {
            const hours = data.find((h) => h.weekday === weekday)!;
            const day = WEEKDAYS[weekday];
            return (
              <div key={weekday} className="flex flex-wrap items-center gap-3">
                <label className="w-36 flex items-center gap-2">
                  <input type="checkbox" className="accent-lacquer" name={`open-${weekday}`} defaultChecked={!hours.closed} />
                  {day}
                </label>
                <Input
                  className="!w-40" type="time" required name={`from-${weekday}`}
                  aria-label={`${day} opens`} defaultValue={hours.opens.slice(0, 5)}
                />
                <span>to</span>
                <Input
                  className="!w-40" type="time" required name={`to-${weekday}`}
                  aria-label={`${day} closes`} defaultValue={hours.closes.slice(0, 5)}
                />
              </div>
            );
          })}
          {saved && <Notice tone="success">Opening hours saved.</Notice>}
          <Button type="submit" disabled={busy}>Save hours</Button>
        </form>
      )}
    </Card>
  );
}

function Closures({ settings }: { settings: Settings }) {
  const { data, error, reload } = useLoad(getClosures);
  const action = useAction();
  const today = dayIn(new Date(), settings.timezone);

  const add = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const element = e.currentTarget;
    const form = new FormData(element);
    const ok = await action.run(() =>
      must(supabase().from('closures').upsert({ day: text(form, 'day'), reason: text(form, 'reason') }))
    );
    if (ok) {
      element.reset();
      await reload();
    }
  };

  const remove = async (day: string) => {
    if (await action.run(() => must(supabase().from('closures').delete().eq('day', day)))) await reload();
  };

  return (
    <Card title="Closed days">
      <p className="text-mute mb-4">
        For holidays and other days off. Appointments that are already booked stay, so cancel those yourself.
      </p>
      <Notice>{error || action.error}</Notice>
      <ul className="divide-y divide-line mb-4">
        {data?.filter((c) => c.day >= today).map((c) => (
          <li key={c.day} className="py-3 flex items-center justify-between gap-4">
            <span>{[c.day, c.reason].filter(Boolean).join(', ')}</span>
            <Button variant="secondary" disabled={action.busy} onClick={() => remove(c.day)}>Open again</Button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="grid gap-4 sm:grid-cols-2">
        <Field label="Day"><Input name="day" type="date" min={today} required /></Field>
        <Field label="Reason (shown publicly)"><Input name="reason" /></Field>
        <div><Button type="submit" disabled={action.busy}>Close this day</Button></div>
      </form>
    </Card>
  );
}

function BookingRules({ settings, onSaved }: { settings: Settings; onSaved: () => Promise<void> }) {
  const { busy, error, saved, run } = useAction();

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const ok = await run(() =>
      must(
        supabase().from('salon_settings').update({
          capacity: number(form, 'capacity'),
          slot_step_min: number(form, 'step'),
          min_notice_min: number(form, 'notice'),
          max_days_ahead: number(form, 'ahead'),
          currency: text(form, 'currency').toUpperCase(),
          timezone: text(form, 'timezone'),
        }).eq('id', true)
      )
    );
    if (ok) await onSaved();
  };

  return (
    <Card title="Booking rules">
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Customers at the same time" hint="Usually the number of stylists working.">
            <Input name="capacity" type="number" min={1} max={100} required defaultValue={settings.capacity} />
          </Field>
          <Field label="Minutes between start times">
            <Input name="step" type="number" min={5} max={240} required defaultValue={settings.slot_step_min} />
          </Field>
          <Field label="Shortest notice in minutes">
            <Input name="notice" type="number" min={0} required defaultValue={settings.min_notice_min} />
          </Field>
          <Field label="Days people can book ahead">
            <Input name="ahead" type="number" min={1} max={365} required defaultValue={settings.max_days_ahead} />
          </Field>
          <Field label="Currency" hint="Three letters, such as EUR.">
            <Input name="currency" pattern="[A-Za-z]{3}" required defaultValue={settings.currency} />
          </Field>
          <Field label="Time zone" hint="Such as Europe/Berlin.">
            <Input name="timezone" required defaultValue={settings.timezone} />
          </Field>
        </div>
        <Notice>{error}</Notice>
        {saved && <Notice tone="success">Booking rules saved.</Notice>}
        <Button type="submit" disabled={busy}>Save rules</Button>
      </form>
    </Card>
  );
}

export default function Hours({ settings, onSettings }: { settings: Settings; onSettings: () => Promise<void> }) {
  return (
    <>
      <WeeklyHours />
      <Closures settings={settings} />
      <BookingRules settings={settings} onSaved={onSettings} />
    </>
  );
}
