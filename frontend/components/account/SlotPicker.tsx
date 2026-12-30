'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Input, Notice } from './ui';
import { Skeleton } from '@/components/motion/Skeleton';
import { addDays, dayIn, shortDay, timeIn, weekdayOf } from '@/lib/format';
import { errorText, type BusinessHours, type Closure, type Settings, type Slot } from '@/lib/salon';

export interface Calendar {
  settings: Settings;
  hours: BusinessHours[];
  closures: Closure[];
}

const chip = (selected: boolean) =>
  `min-h-[44px] border px-3 py-2 transition-colors ${
    selected ? 'border-lacquer bg-lacquer text-white' : 'border-plum/30 bg-white hover:border-lacquer'
  }`;

export default function SlotPicker({ load, loadKey, calendar, day, slot, full, onDay, onSlot }: {
  load: (day: string) => Promise<Slot[]>;
  /** Change this to load the times again. */
  loadKey: string;
  calendar: Calendar;
  day: string;
  slot: string;
  /** Shown when an open day has no free times left. */
  full?: ReactNode;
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
    load(day)
      .then((loaded) => {
        if (!current) return;
        setSlots(loaded);
        // A time carried over from before logging in may be gone by now.
        if (slot) onSlot(loaded.find((s) => Date.parse(s.starts_at) === Date.parse(slot)) ?? null);
      })
      .catch((err) => current && setError(errorText(err)));
    return () => {
      current = false;
    };
    // Only a new day or key needs new times, not a new choice of time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadKey, day]);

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
              {shortDay(d)}
            </button>
          ))}
        </div>
        <label className="mt-4 flex flex-wrap items-center gap-3">
          <span className="text-sm text-mute">Or another day</span>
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
          {slots === null && (
            <>
              <p role="status" className="sr-only">Loading free times…</p>
              <div aria-hidden className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {Array.from({ length: 12 }, (_, i) => <Skeleton key={i} className="h-11" />)}
              </div>
            </>
          )}
          {slots?.length === 0 && (
            <div className="space-y-4">
              <p className="text-mute">
                {isOpen(day) ? 'No free times on this day. Please try another.' : 'We are closed on this day.'}
              </p>
              {isOpen(day) && full}
            </div>
          )}
          {!!slots?.length && (
            <div className="handoff-content grid grid-cols-3 gap-2 sm:grid-cols-6" role="group" aria-label="Time">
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
