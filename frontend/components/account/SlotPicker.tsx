'use client';

import { useEffect, useState } from 'react';
import { Input, Notice } from './ui';
import { addDays, dayIn, timeIn, weekdayOf } from '@/lib/format';
import { errorText, getSlots, type BusinessHours, type Closure, type Settings, type Slot } from '@/lib/salon';

export interface Calendar {
  settings: Settings;
  hours: BusinessHours[];
  closures: Closure[];
}

const chip = (selected: boolean) =>
  `rounded-lg border px-3 py-2 transition-colors ${
    selected ? 'bg-amber-600 border-amber-600 text-white' : 'bg-white border-gray-300 hover:border-amber-600'
  }`;

export default function SlotPicker({ serviceSlug, calendar, day, slot, refresh = 0, onDay, onSlot }: {
  serviceSlug: string;
  calendar: Calendar;
  day: string;
  slot: string;
  /** Change this to load the times again. */
  refresh?: number;
  onDay: (day: string) => void;
  onSlot: (slot: Slot | null) => void;
}) {
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [error, setError] = useState('');
  const { settings, hours, closures } = calendar;

  const today = dayIn(new Date(), settings.timezone);
  const lastDay = addDays(today, settings.max_days_ahead);
  const isOpen = (candidate: string) =>
    !hours.find((h) => h.weekday === weekdayOf(candidate))?.closed &&
    !closures.some((c) => c.day === candidate);
  const soon: string[] = [];
  for (let d = today; d <= lastDay && soon.length < 10; d = addDays(d, 1)) {
    if (isOpen(d)) soon.push(d);
  }

  useEffect(() => {
    if (!day) return;
    let current = true;
    setSlots(null);
    setError('');
    getSlots(serviceSlug, day)
      .then((loaded) => current && setSlots(loaded))
      .catch((err) => current && setError(errorText(err)));
    return () => {
      current = false;
    };
  }, [serviceSlug, day, refresh]);

  const pickDay = (value: string) => {
    onSlot(null);
    onDay(value);
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Day">
          {soon.map((d) => (
            <button key={d} type="button" aria-pressed={d === day} onClick={() => pickDay(d)} className={chip(d === day)}>
              {new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' })
                .format(new Date(`${d}T00:00:00Z`))}
            </button>
          ))}
        </div>
        <label className="mt-4 flex flex-wrap items-center gap-3">
          <span className="text-sm text-gray-600">Or another day</span>
          <Input
            type="date"
            className="!w-auto"
            min={today}
            max={lastDay}
            value={day}
            onChange={(e) => pickDay(e.target.value)}
          />
        </label>
      </div>

      <Notice>{error}</Notice>
      {day && !error && (
        <div>
          {slots === null && <p className="text-gray-600">Loading free times…</p>}
          {slots?.length === 0 && (
            <p className="text-gray-600">
              {isOpen(day) ? 'No free times on this day. Please try another.' : 'We are closed on this day.'}
            </p>
          )}
          {!!slots?.length && (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2" role="group" aria-label="Time">
              {slots.map((s) => (
                <button
                  key={s.starts_at}
                  type="button"
                  aria-pressed={s.starts_at === slot}
                  onClick={() => onSlot(s)}
                  className={chip(s.starts_at === slot)}
                >
                  {timeIn(s.starts_at, settings.timezone)}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
