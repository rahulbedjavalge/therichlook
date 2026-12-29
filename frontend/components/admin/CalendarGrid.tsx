'use client';

import { useEffect, useRef, useState } from 'react';
import { STATUS_LABELS } from '@/components/account/status';
import { isPaid, type TimeOff, type Visit } from '@/lib/admin';
import { clock, dayIn, minuteIn } from '@/lib/format';
import { serviceNames } from '@/lib/salon';
import { lanes } from './calendarLayout';
import { useSalon } from './context';

const PX = 1.3; // height of one minute
const SNAP = 15;

export interface Column {
  key: string;
  title: string;
  subtitle?: string;
  day: string;
  staffId: string | null;
  /** Minutes in which the person works, or null for a day off. */
  works: { start: number; end: number } | null;
  visits: Visit[];
  timeOff: TimeOff[];
}

interface Drag {
  visit: Visit;
  length: number;
  grab: number;
  startX: number;
  startY: number;
  moved: boolean;
  column: number;
  minute: number;
}

export default function CalendarGrid({ columns, from, to, onSlot, onVisit, onTimeOff, onMove }: {
  columns: Column[];
  from: number;
  to: number;
  onSlot: (column: Column, minute: number) => void;
  onVisit: (visit: Visit) => void;
  onTimeOff: (off: TimeOff) => void;
  onMove: (visit: Visit, column: Column, minute: number) => void;
}) {
  const { settings, staff } = useSalon();
  const { timezone } = settings;
  const body = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const skipClick = useRef(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const today = dayIn(now, timezone);
  const nowMinute = minuteIn(now.toISOString(), timezone);
  const hours = Array.from({ length: Math.ceil((to - from) / 60) }, (_, i) => from + i * 60);
  const color = (id: string | null) => staff.find((m) => m.id === id)?.color ?? '#6d5661';

  /** Start and end within the day of the column, also for something that spans several days. */
  const within = (item: { starts_at: string; ends_at: string }, day: string) => ({
    start: dayIn(new Date(item.starts_at), timezone) < day ? from : minuteIn(item.starts_at, timezone),
    end: dayIn(new Date(item.ends_at), timezone) > day ? to : minuteIn(item.ends_at, timezone),
  });

  // Dragging is for the mouse. On a touch screen it would get in the way of scrolling,
  // and opening the visit changes its time as well.
  const down = (e: React.PointerEvent, visit: Visit, column: number, start: number, length: number) => {
    skipClick.current = false;
    if (e.pointerType !== 'mouse' || e.button !== 0 || !['booked', 'arrived'].includes(visit.status)) return;
    const grab = (e.clientY - e.currentTarget.getBoundingClientRect().top) / PX;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ visit, length, grab, startX: e.clientX, startY: e.clientY, moved: false, column, minute: start });
  };
  const move = (e: React.PointerEvent) => {
    if (!drag || !body.current) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 6) return;
    const cells = [...body.current.querySelectorAll<HTMLElement>('[data-column]')];
    const hit = cells.findIndex((cell) => {
      const box = cell.getBoundingClientRect();
      return e.clientX >= box.left && e.clientX < box.right;
    });
    const column = hit < 0 ? drag.column : hit;
    const y = (e.clientY - cells[column].getBoundingClientRect().top) / PX - drag.grab;
    const minute = Math.min(to - drag.length, Math.max(from, Math.round((from + y) / SNAP) * SNAP));
    setDrag({ ...drag, moved: true, column, minute });
  };
  const up = () => {
    if (drag?.moved) {
      skipClick.current = true;
      onMove(drag.visit, columns[drag.column], drag.minute);
    }
    setDrag(null);
  };

  return (
    <div className="overflow-auto border border-line bg-white" style={{ maxHeight: 'calc(100dvh - 11rem)' }}>
      <div style={{ minWidth: `${3.5 + columns.length * 8.5}rem` }}>
        <div className="sticky top-0 z-20 flex border-b border-line bg-white">
          <div className="sticky left-0 z-10 w-14 shrink-0 bg-white" />
          {columns.map((c) => (
            <div key={c.key} className="min-w-0 flex-1 border-l border-line px-3 py-2">
              <p className={`truncate font-medium ${c.day === today ? 'text-lacquer' : ''}`}>{c.title}</p>
              <p className="truncate text-sm text-mute">{c.subtitle ?? (c.works ? '' : 'Day off')}</p>
            </div>
          ))}
        </div>

        <div ref={body} className="relative flex" style={{ height: (to - from) * PX }}>
          <div className="sticky left-0 z-10 w-14 shrink-0 bg-white">
            {hours.map((h) => (
              <span key={h} className="absolute right-2 -translate-y-1/2 text-xs text-mute first:translate-y-0" style={{ top: (h - from) * PX }}>
                {clock(h)}
              </span>
            ))}
          </div>

          {columns.map((c, index) => {
            const placed = c.visits.map((v) => ({ v, ...within(v, c.day), id: v.id }));
            const side = lanes(placed);
            return (
              <div key={c.key} data-column className="relative min-w-0 flex-1 border-l border-line">
                {/* One button per half hour, so the keyboard can pick a time too. */}
                {Array.from({ length: Math.ceil((to - from) / 30) }, (_, i) => from + i * 30).map((m) => {
                  const working = c.works && m >= c.works.start && m < c.works.end;
                  return (
                    <button
                      key={m}
                      type="button"
                      aria-label={`Book ${c.title} at ${clock(m)}`}
                      onClick={() => onSlot(c, m)}
                      className={`absolute inset-x-0 border-t ${m % 60 ? 'border-line/40' : 'border-line'} ${
                        working ? 'hover:bg-powder-light' : 'bg-powder/60 hover:bg-powder'
                      }`}
                      style={{ top: (m - from) * PX, height: 30 * PX }}
                    />
                  );
                })}

                {c.timeOff.map((t) => {
                  const { start, end } = within(t, c.day);
                  const top = Math.max(start, from);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onTimeOff(t)}
                      className="absolute inset-x-0.5 z-[1] overflow-hidden border border-plum/20 bg-[repeating-linear-gradient(135deg,#ead9dc_0_6px,#f7f0f1_6px_12px)] px-2 py-1 text-left text-sm"
                      style={{ top: (top - from) * PX, height: Math.max(18, (Math.min(end, to) - top) * PX) }}
                    >
                      {t.reason || 'Time off'}
                    </button>
                  );
                })}

                {placed.map(({ v, start, end }) => {
                  const { lane, of } = side.get(v.id)!;
                  const dragging = drag?.moved && drag.visit.id === v.id;
                  const done = v.status === 'completed';
                  const height = Math.max(22, (end - start) * PX - 2);
                  const who = v.client?.full_name || 'Walk-in';
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onPointerDown={(e) => down(e, v, index, start, end - start)}
                      onPointerMove={move}
                      onPointerUp={up}
                      onPointerCancel={() => setDrag(null)}
                      onClick={() => !skipClick.current && onVisit(v)}
                      aria-label={`${clock(start)} ${who}, ${serviceNames(v)}, ${STATUS_LABELS[v.status]}`}
                      title={`${clock(start)} to ${clock(end)}, ${who}, ${serviceNames(v)}`}
                      className={`absolute z-[2] overflow-hidden border border-l-4 bg-white px-2 py-0.5 text-left text-sm leading-tight shadow-sm hover:z-[3] ${
                        dragging ? 'opacity-40' : ''
                      } ${done ? 'text-mute' : ''}`}
                      style={{
                        top: (start - from) * PX,
                        height,
                        left: `calc(${(lane / of) * 100}% + 2px)`,
                        width: `calc(${100 / of}% - 4px)`,
                        borderColor: color(v.staff_id),
                        backgroundColor: done ? '#fff' : `color-mix(in srgb, ${color(v.staff_id)} 14%, white)`,
                      }}
                    >
                      <span className="block truncate font-medium">
                        {who}
                        {v.client?.card?.alerts && <span title={v.client.card.alerts}> ⚠</span>}
                      </span>
                      {height > 34 && <span className="block truncate">{serviceNames(v)}</span>}
                      {height > 52 && (
                        <span className="block truncate text-mute">
                          {clock(start)}
                          {v.status !== 'booked' && `, ${isPaid(v) ? 'Paid' : STATUS_LABELS[v.status]}`}
                        </span>
                      )}
                    </button>
                  );
                })}

                {drag?.moved && drag.column === index && (
                  <div
                    className="pointer-events-none absolute inset-x-1 z-[4] border-2 border-lacquer bg-white/90 px-2 text-sm font-medium"
                    style={{ top: (drag.minute - from) * PX, height: drag.length * PX }}
                  >
                    {clock(drag.minute)}
                  </div>
                )}

                {c.day === today && nowMinute >= from && nowMinute <= to && (
                  <div className="pointer-events-none absolute inset-x-0 z-[3] border-t-2 border-lacquer" style={{ top: (nowMinute - from) * PX }} />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
