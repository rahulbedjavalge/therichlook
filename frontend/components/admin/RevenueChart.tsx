'use client';

import { useState } from 'react';
import { shortDay } from '@/lib/format';
import { useSalon } from './context';

interface Bar {
  key: string;
  label: string;
  cents: number;
}

/** Daily takings, or monthly ones when the period is long. */
function toBars(days: { day: string; cents: number }[]): Bar[] {
  if (days.length <= 62) return days.map((d) => ({ key: d.day, label: shortDay(d.day), cents: d.cents }));
  const months = new Map<string, number>();
  for (const d of days) months.set(d.day.slice(0, 7), (months.get(d.day.slice(0, 7)) ?? 0) + d.cents);
  return [...months].map(([key, cents]) => ({
    key,
    cents,
    label: new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', month: 'short', year: 'numeric' }).format(new Date(`${key}-01`)),
  }));
}

/** A round number at or above the highest bar, so the scale is easy to read. */
function ceiling(value: number) {
  if (value <= 0) return 100;
  const power = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= value)!;
}

export default function RevenueChart({ days }: { days: { day: string; cents: number }[] }) {
  const { price } = useSalon();
  const [active, setActive] = useState<string | null>(null);
  const bars = toBars(days);
  const top = ceiling(Math.max(...bars.map((b) => b.cents)));
  const every = Math.ceil(bars.length / 8);

  return (
    <div>
      <div className="relative ml-16 h-56 border-b border-plum/40">
        {[1, 0.5].map((part) => (
          <div key={part} className="absolute inset-x-0 border-t border-line" style={{ bottom: `${part * 100}%` }}>
            <span className="absolute -left-16 w-14 -translate-y-1/2 text-right text-xs text-mute">{price(top * part)}</span>
          </div>
        ))}
        <span className="absolute -left-16 bottom-0 w-14 translate-y-1/2 text-right text-xs text-mute">{price(0)}</span>
        <div className="absolute inset-0 flex items-end gap-[2px]" onMouseLeave={() => setActive(null)}>
          {bars.map((b, i) => (
            <div key={b.key} className="relative flex h-full flex-1 items-end justify-center" onMouseEnter={() => setActive(b.key)}>
              <div
                className={`w-full max-w-[24px] rounded-t-[4px] ${active === b.key ? 'bg-lacquer-dark' : 'bg-lacquer'}`}
                style={{ height: `${(b.cents / top) * 100}%` }}
              />
              {active === b.key && (
                <div
                  className={`pointer-events-none absolute z-10 whitespace-nowrap border border-line bg-white px-3 py-2 text-sm shadow ${
                    i < bars.length / 2 ? 'left-0' : 'right-0'
                  }`}
                  style={{ bottom: `min(${(b.cents / top) * 100}% + 8px, 75%)` }}
                >
                  <span className="block font-medium">{price(b.cents)}</span>
                  <span className="text-mute">{b.label}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="ml-16 flex gap-[2px] overflow-hidden pt-2 text-xs text-mute" aria-hidden="true">
        {bars.map((b, i) => (
          <span key={b.key} className="relative h-4 flex-1">
            {i % every === 0 && <span className="absolute left-0 whitespace-nowrap">{b.label}</span>}
          </span>
        ))}
      </div>
      <details className="mt-4">
        <summary className="link inline cursor-pointer">Show as a table</summary>
        <table className="mt-3 w-full max-w-sm text-left">
          <thead><tr><th className="py-1 font-medium">When</th><th className="py-1 text-right font-medium">Taken</th></tr></thead>
          <tbody>
            {bars.map((b) => (
              <tr key={b.key} className="border-t border-line"><td className="py-1">{b.label}</td><td className="py-1 text-right">{price(b.cents)}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
