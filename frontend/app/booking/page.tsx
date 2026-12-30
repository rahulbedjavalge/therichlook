'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/auth';
import SlotPicker from '@/components/account/SlotPicker';
import { Button, Card, Field, Loading, Notice, Page } from '@/components/account/ui';
import SearchExpand from '@/components/motion/SearchExpand';
import Switch from '@/components/motion/Switch';
import { useLoad } from '@/hooks/useLoad';
import { dateIn, duration, money, shortDay, timeIn } from '@/lib/format';
import {
  book, errorText, getCategories, getClosures, getHours, getServices, getSettings, getSlots, getStaff, getStaffServices,
  joinWaitlist, type Slot,
} from '@/lib/salon';

function BookingForm() {
  const params = useSearchParams();
  const router = useRouter();
  const { user, loading } = useAuth();
  const { data, error: loadError } = useLoad(async () => {
    const [services, categories, staff, staffServices, settings, hours, closures] = await Promise.all([
      getServices(), getCategories(), getStaff(), getStaffServices(), getSettings(), getHours(), getClosures(),
    ]);
    const shown = categories.filter((c) => c.active);
    return {
      // The same rule as the public menu: a service shows with its category.
      services: services.filter((s) => s.active && shown.some((c) => c.slug === s.category_slug)),
      categories: shown,
      staff: staff.filter((m) => m.active && m.online),
      staffServices,
      calendar: { settings, hours, closures },
    };
  });

  // The choice is kept in the address, so it survives logging in halfway.
  const [picked, setPicked] = useState<string[]>(() => (params.get('service') ?? '').split(',').filter(Boolean));
  const [staffId, setStaffId] = useState(params.get('with') ?? '');
  const [day, setDay] = useState(params.get('day') ?? '');
  const [startsAt, setStartsAt] = useState(() => {
    const at = params.get('at') ?? '';
    return Number.isNaN(Date.parse(at)) ? '' : at;
  });
  const [price, setPrice] = useState<number | null>(null);
  const [notes, setNotes] = useState('');
  const [search, setSearch] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<'booked' | 'waiting' | null>(null);

  if (loadError) return <Page title="Book an appointment"><Notice>{loadError}</Notice></Page>;
  if (!data || loading) return <Loading />;

  const { services, categories, staff, staffServices, calendar } = data;
  const { timezone, currency, policy } = calendar.settings;
  const chosen = services.filter((s) => picked.includes(s.slug));
  const slugs = chosen.map((s) => s.slug);
  const minutes = chosen.reduce((sum, s) => sum + s.duration_min, 0);
  const fullPrice = chosen.reduce((sum, s) => sum + s.price_cents, 0);
  const from = chosen.some((s) => s.price_from) ? 'from ' : '';
  const wanted = search.trim().toLowerCase();
  const matches = (s: (typeof services)[number]) =>
    `${s.name} ${s.description} ${categories.find((c) => c.slug === s.category_slug)?.name}`.toLowerCase().includes(wanted);
  const able = staff.filter((m) =>
    chosen.every((s) => staffServices.some((x) => x.staff_id === m.id && x.service_id === s.id))
  );
  const person = able.find((m) => m.id === staffId);

  const pickSlot = (slot: Slot | null) => {
    setStartsAt(slot?.starts_at ?? '');
    setPrice(slot?.price_cents ?? null);
  };
  const toggle = (slug: string) => {
    setPicked(picked.includes(slug) ? picked.filter((p) => p !== slug) : [...slugs, slug]);
    pickSlot(null);
  };

  const goToLogin = () => {
    const next = `/booking?${new URLSearchParams({
      service: slugs.join(','), ...(person && { with: person.id }), day, ...(startsAt && { at: startsAt }),
    })}`;
    router.push(`/login?next=${encodeURIComponent(next)}`);
  };

  const run = async (action: () => Promise<unknown>, result: 'booked' | 'waiting') => {
    setError('');
    setBusy(true);
    try {
      await action();
      setDone(result);
    } catch (err) {
      setError(errorText(err));
      if (result === 'booked') {
        pickSlot(null);
        setRefresh((n) => n + 1);
      }
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <Page title={done === 'booked' ? 'You’re booked' : 'You’re on the waitlist'}>
        <Card>
          <p className="text-lg font-medium">{chosen.map((s) => s.name).join(' + ')}</p>
          {done === 'booked' ? (
            <p>{dateIn(startsAt, timezone)} at {timeIn(startsAt, timezone)}{person && `, with ${person.name}`}</p>
          ) : (
            <p>We will get in touch if a time opens up on {shortDay(day)}.</p>
          )}
          <Link href="/dashboard" className="mt-4 inline-block link">See your appointments</Link>
        </Card>
      </Page>
    );
  }

  return (
    <Page title="Book an appointment" intro="Choose one or more services, then a time that suits you.">
      <Card title="1. Services">
        {services.length === 0 && <p>Online booking opens soon.</p>}
        {services.length > 12 && (
          <div className="mb-4">
            <SearchExpand label="Search services" placeholder="Try beard, colour or facial" value={search} onChange={setSearch} />
          </div>
        )}
        {wanted && !services.some(matches) && <p role="status" className="py-4 text-mute">Nothing matches that. Try another word.</p>}
        {categories.map((c) => {
          const inside = services.filter((s) => s.category_slug === c.slug && matches(s));
          if (!inside.length) return null;
          const count = inside.filter((s) => slugs.includes(s.slug)).length;
          return (
            // Long menus stay short: only categories with a choice start open.
            <details key={`${c.slug}/${wanted !== ''}`} open={count > 0 || wanted !== '' || services.length <= 12} className="unfold border-t border-line first-of-type:border-t-0">
              <summary className="flex min-h-[52px] cursor-pointer items-center justify-between gap-4 py-3">
                <span className="font-display text-xl">{c.name}</span>
                <span className="text-sm text-mute">{count ? `${count} chosen` : `${inside.length} to choose from`}</span>
              </summary>
              <div className="grid gap-3 pb-5 sm:grid-cols-2">
                {inside.map((s) => (
                  <label
                    key={s.id}
                    className={`flex cursor-pointer gap-3 border p-4 ${
                      slugs.includes(s.slug) ? 'border-lacquer bg-powder-light' : 'border-line hover:border-plum'
                    }`}
                  >
                    <Switch checked={slugs.includes(s.slug)} onChange={() => toggle(s.slug)} />
                    <span>
                      <span className="block font-medium">
                        {s.name}
                        {s.audience !== 'everyone' && !/\bwomen|\bmen/i.test(s.name) && <span className="text-mute">, {s.audience}</span>}
                      </span>
                      {s.description && <span className="block text-sm text-mute">{s.description}</span>}
                      <span className="mt-1 block text-sm">
                        {s.price_from && 'from '}{s.price_cents ? money(s.price_cents, currency) : 'Free'} · {duration(s.duration_min)}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </details>
          );
        })}
      </Card>

      {chosen.length > 0 && able.length === 0 && (
        <Notice>
          Nobody can do all of these in one visit. Please book them separately{calendar.settings.phone && ` or call ${calendar.settings.phone}`}.
        </Notice>
      )}

      {chosen.length > 0 && able.length > 0 && (
        <>
          <Card title="2. Who with">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Who with">
              {[{ id: '', name: 'Anyone', title: 'Most free times' }, ...able].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={m.id === (person?.id ?? '')}
                  onClick={() => {
                    setStaffId(m.id);
                    pickSlot(null);
                  }}
                  className={`border px-4 py-2 text-left ${
                    m.id === (person?.id ?? '') ? 'border-lacquer bg-lacquer text-white' : 'border-plum/30 hover:border-lacquer'
                  }`}
                >
                  <span className="block font-medium">{m.name}</span>
                  {m.title && <span className="block text-sm">{m.title}</span>}
                </button>
              ))}
            </div>
          </Card>
          <Card title="3. Day and time">
            <SlotPicker
              load={(d) => getSlots(slugs, d, person?.id ?? null)}
              loadKey={`${slugs.join()}/${person?.id ?? ''}/${refresh}`}
              calendar={calendar}
              day={day}
              slot={startsAt}
              onDay={setDay}
              onSlot={pickSlot}
              full={
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() => (user ? run(() => joinWaitlist(slugs, day, person ? `With ${person.name}` : ''), 'waiting') : goToLogin())}
                >
                  {user ? 'Join the waitlist for this day' : 'Log in to join the waitlist'}
                </Button>
              }
            />
          </Card>
        </>
      )}

      <Notice>{error}</Notice>

      {chosen.length > 0 && able.length > 0 && startsAt && (
        <Card title="4. Confirm">
          <p className="font-medium">{chosen.map((s) => s.name).join(' + ')}</p>
          <p>
            {dateIn(startsAt, timezone)} at {timeIn(startsAt, timezone)}, {duration(minutes)}{person && `, with ${person.name}`}
          </p>
          {price !== null && (
            <p>
              {price < fullPrice && <s className="mr-2 text-mute">{money(fullPrice, currency)}</s>}
              {price ? `${from}${money(price, currency)}, paid at the salon` : 'Free'}
            </p>
          )}
          {policy && <p className="mt-3 whitespace-pre-wrap text-sm text-mute">{policy}</p>}
          {user && (
            <div className="mt-4">
              <Field label="Anything we should know? (optional)">
                <textarea className="field" rows={3} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
              </Field>
            </div>
          )}
          <Button
            className="mt-4"
            busy={busy}
            failed={!!error}
            onClick={() => (user ? run(() => book(slugs, startsAt, person?.id ?? null, notes.trim()), 'booked') : goToLogin())}
          >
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
