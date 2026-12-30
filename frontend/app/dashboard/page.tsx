'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/auth';
import HoldButton from '@/components/motion/HoldButton';
import SlotPicker, { type Calendar } from '@/components/account/SlotPicker';
import { STATUS_LABELS } from '@/components/account/status';
import { Button, Card, Field, Input, Loading, Notice, Page } from '@/components/account/ui';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { useLoad } from '@/hooks/useLoad';
import { dateIn, dayIn, money, shortDay, timeIn } from '@/lib/format';
import {
  cancel, errorText, getClosures, getHours, getMyAppointments, getMyWaitlist, getRescheduleSlots, getSettings,
  reschedule, serviceNames, type Appointment,
} from '@/lib/salon';

function Upcoming({ appointment, calendar, onChanged }: {
  appointment: Appointment;
  calendar: Calendar;
  onChanged: () => Promise<void>;
}) {
  const { timezone, currency, cancel_notice_hours: notice, phone } = calendar.settings;
  const canChange =
    appointment.status === 'booked' && Date.parse(appointment.starts_at) - notice * 3_600_000 > Date.now();
  const [mode, setMode] = useState<'view' | 'move' | 'cancel'>('view');
  const [day, setDay] = useState('');
  const [slot, setSlot] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError('');
    try {
      await action();
      setMode('view');
      await onChanged();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="py-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-medium">{serviceNames(appointment)}</p>
          <p>{dateIn(appointment.starts_at, timezone)} at {timeIn(appointment.starts_at, timezone)}{appointment.staff && `, with ${appointment.staff.name}`}</p>
          <p className="text-sm text-mute">{money(appointment.price_cents, currency)}</p>
        </div>
        {mode === 'view' && canChange && (
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setMode('move')}>Move</Button>
            <HoldButton
              disabled={busy}
              onTap={() => setMode('cancel')}
              onConfirm={() => run(() => cancel(appointment.id))}
              className="btn-secondary !border-lacquer !px-5 !text-lacquer hover:!bg-lacquer/5"
            >
              Cancel
            </HoldButton>
          </div>
        )}
      </div>
      {!canChange && <p className="text-sm text-mute">To change this appointment, please call us{phone && ` on ${phone}`}.</p>}

      <Notice>{error}</Notice>

      {mode === 'cancel' && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-2">Cancel this appointment?</span>
          <Button variant="danger" disabled={busy} onClick={() => run(() => cancel(appointment.id))}>
            Yes, cancel it
          </Button>
          <Button variant="secondary" disabled={busy} onClick={() => setMode('view')}>Keep it</Button>
        </div>
      )}

      {mode === 'move' && (
        <div className="space-y-4">
          <SlotPicker
            load={(d) => getRescheduleSlots(appointment.id, d)}
            loadKey={appointment.id}
            calendar={calendar}
            day={day}
            slot={slot}
            onDay={setDay}
            onSlot={(s) => setSlot(s?.starts_at ?? '')}
          />
          <div className="flex gap-2">
            <Button busy={busy} failed={!!error} disabled={!slot} onClick={() => run(() => reschedule(appointment.id, slot))}>
              Move appointment
            </Button>
            <Button variant="secondary" disabled={busy} onClick={() => setMode('view')}>Keep the old time</Button>
          </div>
        </div>
      )}
    </li>
  );
}

function Profile() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);
    setError('');
    try {
      await updateProfile(name.trim(), phone.trim());
      setSaved(true);
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <Card title="Your details">
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name">
            <Input autoComplete="name" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Phone">
            <Input type="tel" autoComplete="tel" maxLength={40} value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>
        </div>
        <p className="text-mute">{user?.email}</p>
        <Notice>{error}</Notice>
        {saved && <Notice tone="success">Your details are saved.</Notice>}
        <Button type="submit" variant="secondary">Save details</Button>
      </form>
    </Card>
  );
}

export default function DashboardPage() {
  const { user } = useAuthGuard();
  const { data, error, reload } = useLoad(async () => {
    const [appointments, settings, hours, closures] = await Promise.all([
      getMyAppointments(user!.id), getSettings(), getHours(), getClosures(),
    ]);
    const waitlist = await getMyWaitlist(user!.id, dayIn(new Date(), settings.timezone));
    return { appointments, waitlist, calendar: { settings, hours, closures } };
  }, user?.id ?? null);

  if (!user) return <Loading />;
  if (error) return <Page title="Your appointments"><Notice>{error}</Notice></Page>;
  if (!data) return <Loading />;

  const { appointments, waitlist, calendar } = data;
  const { settings } = calendar;
  const isUpcoming = (a: Appointment) => ['booked', 'arrived'].includes(a.status) && new Date(a.starts_at) > new Date();
  const upcoming = appointments.filter(isUpcoming).reverse();
  const past = appointments.filter((a) => !isUpcoming(a));

  return (
    <Page
      title={user.name ? `Hello, ${user.name}` : 'Your appointments'}
      intro={user.role === 'admin' && <Link href="/admin" className="link">Go to salon admin</Link>}
    >
      <Card title="Upcoming appointments">
        {upcoming.length === 0 ? (
          <p>Nothing booked yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {upcoming.map((a) => (
              <Upcoming key={a.id} appointment={a} calendar={calendar} onChanged={reload} />
            ))}
          </ul>
        )}
        {upcoming.length > 0 && settings.cancel_notice_hours > 0 && (
          <p className="mt-2 text-sm text-mute">
            You can move or cancel online until {settings.cancel_notice_hours} hours before.
          </p>
        )}
        <Link href="/booking" className="mt-4 inline-block link">Book an appointment</Link>
      </Card>

      {waitlist.length > 0 && (
        <Card title="Waitlist">
          <p className="mb-2">We will get in touch if a time opens up.</p>
          <ul>{waitlist.map((w) => <li key={w.id}>{shortDay(w.day)}{w.wants && `, ${w.wants}`}</li>)}</ul>
        </Card>
      )}

      {past.length > 0 && (
        <Card title="History">
          <ul className="divide-y divide-line">
            {past.map((a) => (
              <li key={a.id} className="py-3 flex flex-wrap justify-between gap-2">
                <span>{serviceNames(a)}, {dateIn(a.starts_at, calendar.settings.timezone)}</span>
                <span className="text-mute">{STATUS_LABELS[a.status]}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Profile />
    </Page>
  );
}
