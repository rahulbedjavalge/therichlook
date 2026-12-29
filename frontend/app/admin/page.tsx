'use client';

import { useState } from 'react';
import Link from 'next/link';
import { STATUS_LABELS } from '@/components/account/status';
import ReminderLinks from '@/components/admin/ReminderLinks';
import VisitDialog, { type Draft } from '@/components/admin/VisitDialog';
import { useSalon } from '@/components/admin/context';
import { Button, Empty, Heading, Notice, Panel, Stat, Stats } from '@/components/admin/ui';
import { useAction } from '@/components/admin/useAction';
import { useLoad } from '@/hooks/useLoad';
import { useRefresh } from '@/hooks/useRefresh';
import { getProducts, getReport, getVisits, getWaitlist, isPaid, type Visit } from '@/lib/admin';
import { addDays, dayIn, longDay, minuteIn, momentAt, shortDay, timeIn } from '@/lib/format';
import { must, serviceNames } from '@/lib/salon';
import { supabase } from '@/lib/supabase';

export default function TodayPage() {
  const { settings, today, price, staff, services } = useSalon();
  const { timezone } = settings;
  const [open, setOpen] = useState<Visit | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const { error: actionError, run } = useAction();
  const { data, error, reload } = useLoad(async () => {
    const [visits, report, waitlist, products] = await Promise.all([
      getVisits(momentAt(today, '00:00', timezone), momentAt(addDays(today, 2), '00:00', timezone)),
      getReport(today, today),
      getWaitlist(today),
      getProducts(),
    ]);
    return { visits, report, waitlist, low: products.filter((p) => p.active && p.stock <= p.low_stock) };
  }, today);
  useRefresh(reload);

  if (!data) return error ? <Notice>{error}</Notice> : <p role="status" className="text-mute">Loading…</p>;

  const on = (day: string) =>
    data.visits.filter((v) => dayIn(new Date(v.starts_at), timezone) === day && v.status !== 'cancelled');
  const todays = on(today);
  const tomorrow = on(addDays(today, 1)).filter((v) => v.status === 'booked');
  const toCome = todays.filter((v) => ['booked', 'arrived'].includes(v.status));
  const newVisit = () =>
    setDraft({
      day: today,
      minute: Math.min(23 * 60, Math.ceil(minuteIn(new Date().toISOString(), timezone) / 15) * 15),
      staffId: null,
    });

  return (
    <>
      <Heading title={longDay(today)}>
        <Button onClick={newVisit}>New appointment</Button>
      </Heading>
      <Notice>{error || actionError}</Notice>
      {(staff.length === 0 || services.length === 0) && (
        <Notice tone="success">
          To take bookings, add your <Link className="link" href="/admin/services">services</Link>, your{' '}
          <Link className="link" href="/admin/team">team</Link> and your <Link className="link" href="/admin/settings">opening hours</Link>.
        </Notice>
      )}

      <Stats>
        <Stat label="Appointments" value={todays.length} hint={`${toCome.length} still to come`} />
        <Stat label="Taken today" value={price(data.report.revenue_cents)} hint={data.report.tips_cents > 0 && `plus ${price(data.report.tips_cents)} in tips`} />
        <Stat label="Still booked today" value={price(toCome.reduce((sum, v) => sum + (isPaid(v) ? 0 : v.price_cents), 0))} />
        <Stat label="Tomorrow" value={tomorrow.length} hint={`${tomorrow.filter((v) => !v.reminded_at).length} not reminded yet`} />
      </Stats>

      <Panel title="Today" action={<Link href="/admin/calendar" className="link">Open the calendar</Link>}>
        {todays.length === 0 && <Empty>No appointments today.</Empty>}
        <ul className="divide-y divide-line">
          {todays.map((v) => (
            <li key={v.id}>
              <button type="button" onClick={() => setOpen(v)} className="flex w-full flex-wrap items-center gap-x-5 gap-y-1 px-2 py-3 text-left hover:bg-powder-light">
                <span className="w-14 font-medium">{timeIn(v.starts_at, timezone)}</span>
                <span className="min-w-[10rem] flex-1">
                  <span className="block font-medium">{v.client?.full_name || 'Walk-in'}</span>
                  <span className="block text-mute">{serviceNames(v)}{v.staff && `, with ${v.staff.name}`}</span>
                  {v.client?.card?.alerts && <span className="block text-sm text-lacquer">Careful: {v.client.card.alerts}</span>}
                </span>
                <span className="tag">{isPaid(v) ? 'Paid' : STATUS_LABELS[v.status]}</span>
              </button>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="Remind tomorrow’s clients">
        {tomorrow.length === 0 && <Empty>No appointments tomorrow.</Empty>}
        <ul className="divide-y divide-line">
          {tomorrow.map((v) => (
            <li key={v.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-2">
              <span>
                <span className="font-medium">{timeIn(v.starts_at, timezone)} {v.client?.full_name || 'Walk-in'}</span>
                <span className="block text-mute">{serviceNames(v)}</span>
              </span>
              <ReminderLinks visit={v} onSent={reload} />
            </li>
          ))}
        </ul>
        {tomorrow.length > 0 && (
          <p className="mt-3 text-sm text-mute">Each link opens your own app with the message ready to send.</p>
        )}
      </Panel>

      {data.waitlist.length > 0 && (
        <Panel title="Waitlist">
          <ul className="divide-y divide-line">
            {data.waitlist.map((w) => (
              <li key={w.id} className="flex flex-wrap items-center justify-between gap-4 py-3">
                <span>
                  <span className="font-medium">{shortDay(w.day)}, {w.client.full_name || w.client.email}</span>
                  <span className="block text-mute">{[w.wants, w.note, w.client.phone].filter(Boolean).join(' · ')}</span>
                </span>
                <span className="flex gap-2">
                  <Button variant="secondary" onClick={() => setDraft({ day: w.day, minute: 10 * 60, staffId: null, client: w.client })}>Book</Button>
                  <Button
                    variant="secondary"
                    onClick={async () => {
                      if (await run(() => must(supabase().from('waitlist').update({ done: true }).eq('id', w.id)))) await reload();
                    }}
                  >
                    Done
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {data.low.length > 0 && (
        <Panel title="Running low" action={<Link href="/admin/products" className="link">Products</Link>}>
          <ul>{data.low.map((p) => <li key={p.id} className="py-1">{p.name}: {p.stock} left</li>)}</ul>
        </Panel>
      )}

      {draft && <VisitDialog draft={draft} onClose={() => setDraft(null)} onChanged={reload} />}
      {open && <VisitDialog key={open.id} visit={open} onClose={() => setOpen(null)} onChanged={reload} />}
    </>
  );
}
