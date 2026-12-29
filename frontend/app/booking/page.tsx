'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/auth';
import SlotPicker from '@/components/account/SlotPicker';
import { Button, Card, Field, Loading, Notice, Page, inputClass } from '@/components/account/ui';
import { useLoad } from '@/hooks/useLoad';
import { dateIn, duration, money, timeIn } from '@/lib/format';
import { book, errorText, getClosures, getHours, getServices, getSettings, type Slot } from '@/lib/salon';

function BookingForm() {
  const params = useSearchParams();
  const router = useRouter();
  const { user, loading } = useAuth();
  const { data, error: loadError } = useLoad(async () => {
    const [services, settings, hours, closures] = await Promise.all([
      getServices(), getSettings(), getHours(), getClosures(),
    ]);
    return { services: services.filter((s) => s.active), calendar: { settings, hours, closures } };
  });

  // The choice is kept in the address, so it survives logging in halfway.
  const [slug, setSlug] = useState(params.get('service') ?? '');
  const [day, setDay] = useState(params.get('day') ?? '');
  const [startsAt, setStartsAt] = useState(params.get('at') ?? '');
  const [price, setPrice] = useState<number | null>(null);
  const [notes, setNotes] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [booked, setBooked] = useState(false);

  if (loadError) return <Page title="Book an appointment"><Notice>{loadError}</Notice></Page>;
  if (!data || loading) return <Loading />;

  const { services, calendar } = data;
  const { timezone, currency } = calendar.settings;
  const service = services.find((s) => s.slug === slug);

  const pickSlot = (slot: Slot | null) => {
    setStartsAt(slot?.starts_at ?? '');
    setPrice(slot?.price_cents ?? null);
  };

  const confirm = async () => {
    if (!service) return;
    if (!user) {
      const next = `/booking?${new URLSearchParams({ service: slug, day, at: startsAt })}`;
      router.push(`/login?next=${encodeURIComponent(next)}`);
      return;
    }
    setError('');
    setBusy(true);
    try {
      await book(slug, startsAt, notes.trim());
      setBooked(true);
    } catch (err) {
      setError(errorText(err));
      pickSlot(null);
      setRefresh((n) => n + 1);
    } finally {
      setBusy(false);
    }
  };

  if (booked && service) {
    return (
      <Page title="You're booked" narrow>
        <Card>
          <p className="text-lg font-semibold">{service.name}</p>
          <p>{dateIn(startsAt, timezone)} at {timeIn(startsAt, timezone)}</p>
          <Link href="/dashboard" className="mt-4 inline-block underline">See or change your appointments</Link>
        </Card>
      </Page>
    );
  }

  return (
    <Page title="Book an appointment" intro="Choose a service, then a time that suits you.">
      <Card title="1. Service">
        {services.length === 0 && <p>Online booking opens soon.</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          {services.map((s) => (
            <label
              key={s.id}
              className={`flex gap-3 rounded-lg border p-4 cursor-pointer ${
                s.slug === slug ? 'border-amber-600 bg-amber-50' : 'border-gray-300'
              }`}
            >
              <input
                type="radio"
                name="service"
                className="mt-1"
                checked={s.slug === slug}
                onChange={() => {
                  setSlug(s.slug);
                  pickSlot(null);
                }}
              />
              <span>
                <span className="block font-semibold">{s.name}</span>
                {s.description && <span className="block text-sm text-gray-600">{s.description}</span>}
                <span className="block text-sm mt-1">
                  {money(s.price_cents, currency)} · {duration(s.duration_min)}
                </span>
              </span>
            </label>
          ))}
        </div>
      </Card>

      {service && (
        <Card title="2. Day and time">
          <SlotPicker
            serviceSlug={slug}
            calendar={calendar}
            day={day}
            slot={startsAt}
            refresh={refresh}
            onDay={setDay}
            onSlot={pickSlot}
          />
        </Card>
      )}

      <Notice>{error}</Notice>

      {service && startsAt && (
        <Card title="3. Confirm">
          <p className="font-semibold">{service.name}</p>
          <p>
            {dateIn(startsAt, timezone)} at {timeIn(startsAt, timezone)}, {duration(service.duration_min)}
          </p>
          {price !== null && (
            <p>
              {price < service.price_cents && (
                <s className="text-gray-500 mr-2">{money(service.price_cents, currency)}</s>
              )}
              {money(price, currency)}
            </p>
          )}
          {user && (
            <div className="mt-4">
              <Field label="Anything we should know? (optional)">
                <textarea
                  className={inputClass}
                  rows={3}
                  maxLength={500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </Field>
            </div>
          )}
          <Button className="mt-4" disabled={busy} onClick={confirm}>
            {user ? (busy ? 'Booking…' : 'Confirm booking') : 'Log in to confirm'}
          </Button>
        </Card>
      )}
    </Page>
  );
}

export default function BookingPage() {
  return (
    <Suspense fallback={<Loading />}>
      <BookingForm />
    </Suspense>
  );
}
