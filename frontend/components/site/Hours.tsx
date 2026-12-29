'use client';

import { useSalonInfo } from './SalonInfo';

const time = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'am' : 'pm'}`;
};

/** Weekly opening hours, Monday first, with neighbouring equal days joined. */
export default function Hours({ className = '' }: { className?: string }) {
  const { hours } = useSalonInfo();
  const rows: { from: string; to: string; text: string }[] = [];
  for (const d of [...hours.slice(1), hours[0]]) {
    const text = d.open && d.close ? `${time(d.open)} to ${time(d.close)}` : 'Closed';
    const last = rows[rows.length - 1];
    if (last?.text === text) last.to = d.day;
    else rows.push({ from: d.day, to: d.day, text });
  }
  return (
    <dl className={`grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 ${className}`}>
      {rows.map((r) => (
        <div key={r.from} className="contents">
          <dt>{r.from === r.to ? r.from : `${r.from} to ${r.to}`}</dt>
          <dd className="tabular-nums">{r.text}</dd>
        </div>
      ))}
    </dl>
  );
}
