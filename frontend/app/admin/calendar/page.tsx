'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import CalendarGrid, { type Column } from '@/components/admin/CalendarGrid';
import TimeOffDialog from '@/components/admin/TimeOffDialog';
import VisitDialog, { type Draft } from '@/components/admin/VisitDialog';
import { useSalon } from '@/components/admin/context';
import { Button, Heading, Input, Notice } from '@/components/admin/ui';
import { useAction } from '@/components/admin/useAction';
import { useLoad } from '@/hooks/useLoad';
import { useRefresh } from '@/hooks/useRefresh';
import { CONFLICT, getTimeOff, getVisits, moveVisit, type TimeOff, type Visit } from '@/lib/admin';
import { addDays, clock, dayIn, longDay, minuteIn, minutesOf, mondayOf, momentAt, shortDay, weekdayOf } from '@/lib/format';
import { SalonError } from '@/lib/salon';

export default function CalendarPage() {
  const { settings, staff, staffHours, hours, closures, today } = useSalon();
  const { timezone } = settings;
  const [view, setView] = useState<'day' | 'week'>('day');
  const [day, setDay] = useState(today);
  const [person, setPerson] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [open, setOpen] = useState<Visit | null>(null);
  const [blocking, setBlocking] = useState<TimeOff | 'new' | null>(null);
  const [clash, setClash] = useState<{ message: string; retry: () => void } | null>(null);
  const { error: moveError, run } = useAction();

  const first = view === 'day' ? day : mondayOf(day);
  const days = view === 'day' ? 1 : 7;
  const { data, error, reload } = useLoad(async () => {
    const from = momentAt(first, '00:00', timezone);
    const to = momentAt(addDays(first, days), '00:00', timezone);
    const [visits, timeOff] = await Promise.all([getVisits(from, to), getTimeOff(from, to)]);
    return { visits: visits.filter((v) => v.status !== 'cancelled' && v.status !== 'no_show'), timeOff };
  }, `${first}/${days}`);
  useRefresh(reload);

  const visits = data?.visits ?? [];
  const timeOff = data?.timeOff ?? [];
  const dayOf = (iso: string) => dayIn(new Date(iso), timezone);

  const works = (staffId: string, d: string): Column['works'] => {
    const salon = hours.find((h) => h.weekday === weekdayOf(d));
    const own = staffHours.find((h) => h.staff_id === staffId && h.weekday === weekdayOf(d));
    if (!salon || salon.closed || !own || closures.some((c) => c.day === d)) return null;
    return {
      start: Math.max(minutesOf(salon.opens), minutesOf(own.starts)),
      end: Math.min(minutesOf(salon.closes), minutesOf(own.ends)),
    };
  };
  const offOn = (d: string, staffId?: string) =>
    timeOff.filter((t) => (!staffId || t.staff_id === staffId) && dayOf(t.starts_at) <= d && dayOf(t.ends_at) >= d);

  let columns: Column[];
  if (view === 'day') {
    // Someone who left the team still shows on days with their appointments.
    columns = staff
      .filter((m) => m.active || visits.some((v) => v.staff_id === m.id))
      .map((m) => ({
        key: m.id, title: m.name, day, staffId: m.id, works: works(m.id, day),
        visits: visits.filter((v) => v.staff_id === m.id), timeOff: offOn(day, m.id),
      }));
    const loose = visits.filter((v) => !v.staff_id);
    if (loose.length) {
      columns.unshift({ key: 'none', title: 'Nobody yet', subtitle: '', day, staffId: null, works: null, visits: loose, timeOff: [] });
    }
  } else {
    columns = Array.from({ length: 7 }, (_, i) => addDays(first, i)).map((d) => {
      const salon = hours.find((h) => h.weekday === weekdayOf(d));
      const closed = closures.find((c) => c.day === d);
      return {
        key: d, title: shortDay(d), day: d, staffId: person || null,
        subtitle: closed ? closed.reason || 'Closed' : salon?.closed ? 'Closed' : '',
        works: person
          ? works(person, d)
          : salon && !salon.closed && !closed
            ? { start: minutesOf(salon.opens), end: minutesOf(salon.closes) }
            : null,
        visits: visits.filter((v) => dayOf(v.starts_at) === d && (!person || v.staff_id === person)),
        timeOff: person ? offOn(d, person) : [],
      };
    });
  }

  // The hours on screen cover the opening hours and anything booked outside them.
  const openDays = hours.filter((h) => !h.closed);
  const starts = [...openDays.map((h) => minutesOf(h.opens)), ...visits.map((v) => minuteIn(v.starts_at, timezone))];
  const ends = [...openDays.map((h) => minutesOf(h.closes)), ...visits.map((v) => minuteIn(v.ends_at, timezone))];
  const from = Math.floor(Math.min(9 * 60, ...starts) / 60) * 60;
  const to = Math.min(24 * 60, Math.ceil(Math.max(18 * 60, ...ends) / 60) * 60);

  const move = async (visit: Visit, column: Column, minute: number, force = false) => {
    const staffId = view === 'day' ? column.staffId : visit.staff_id;
    const startsAt = momentAt(column.day, clock(minute), timezone);
    if (staffId === visit.staff_id && Date.parse(startsAt) === Date.parse(visit.starts_at)) return;
    setClash(null);
    await run(async () => {
      try {
        await moveVisit(visit.id, staffId, startsAt, force);
      } catch (err) {
        if (!(err instanceof SalonError && err.code === CONFLICT)) throw err;
        setClash({ message: err.message, retry: () => move(visit, column, minute, true) });
      }
    });
    await reload();
  };

  const newVisit = () => {
    const now = minuteIn(new Date().toISOString(), timezone);
    const next = Math.min(23 * 60, Math.ceil(now / 15) * 15);
    setDraft({ day, minute: day === today ? next : from + 60, staffId: null });
  };

  return (
    <>
      <Heading title="Calendar">
        <Button variant="secondary" onClick={() => setBlocking('new')}>Block time</Button>
        <Button onClick={newVisit}>New appointment</Button>
      </Heading>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" aria-label={`Previous ${view}`} onClick={() => setDay(addDays(day, -days))}><ChevronLeft aria-hidden size={20} /></Button>
        <Button variant="secondary" onClick={() => setDay(today)}>Today</Button>
        <Button variant="secondary" aria-label={`Next ${view}`} onClick={() => setDay(addDays(day, days))}><ChevronRight aria-hidden size={20} /></Button>
        <Input type="date" aria-label="Go to day" className="!w-auto" value={day} onChange={(e) => e.target.value && setDay(e.target.value)} />
        <p className="px-2 font-display text-xl" aria-live="polite">
          {view === 'day' ? longDay(day) : `${shortDay(first)} to ${shortDay(addDays(first, 6))}`}
        </p>
        <div className="ml-auto flex flex-wrap gap-2">
          {view === 'week' && (
            <select aria-label="Whose week" className="field !w-auto" value={person} onChange={(e) => setPerson(e.target.value)}>
              <option value="">Whole team</option>
              {staff.filter((m) => m.active).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          )}
          <div role="group" aria-label="View" className="flex">
            {(['day', 'week'] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={v === view}
                onClick={() => setView(v)}
                className={`min-h-[48px] border px-5 capitalize ${v === view ? 'border-plum bg-plum text-white' : 'border-plum/30 hover:border-plum'}`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      </div>

      <Notice>{error || moveError}</Notice>
      {clash && (
        <div role="alert" className="notice flex flex-wrap items-center gap-3">
          <span>{clash.message} The appointment was not moved.</span>
          <Button variant="secondary" onClick={clash.retry}>Move anyway</Button>
          <Button variant="secondary" onClick={() => setClash(null)}>Leave it</Button>
        </div>
      )}

      {columns.length === 0 ? (
        <Notice tone="success">Add someone on the Team page first. The calendar shows one column for each person.</Notice>
      ) : (
        <CalendarGrid
          columns={columns}
          from={from}
          to={to}
          onSlot={(c, minute) => setDraft({ day: c.day, minute, staffId: c.staffId })}
          onVisit={setOpen}
          onTimeOff={setBlocking}
          onMove={move}
        />
      )}

      {draft && <VisitDialog draft={draft} onClose={() => setDraft(null)} onChanged={reload} />}
      {open && <VisitDialog key={open.id} visit={open} onClose={() => setOpen(null)} onChanged={reload} />}
      {blocking && (
        <TimeOffDialog
          off={blocking === 'new' ? undefined : blocking}
          day={day}
          onClose={() => setBlocking(null)}
          onChanged={reload}
        />
      )}
    </>
  );
}
