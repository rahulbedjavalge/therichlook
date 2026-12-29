import { addDays, mondayOf } from '@/lib/format';
import { useSalon } from './context';
import { Input } from './ui';

export interface Range {
  from: string;
  to: string;
}

export const monthOf = (day: string): Range => ({
  from: `${day.slice(0, 7)}-01`,
  to: addDays(`${addDays(`${day.slice(0, 7)}-28`, 4).slice(0, 7)}-01`, -1),
});

export default function RangePicker({ range, onChange }: { range: Range; onChange: (range: Range) => void }) {
  const { today } = useSalon();
  const presets: [string, Range][] = [
    ['Today', { from: today, to: today }],
    ['This week', { from: mondayOf(today), to: addDays(mondayOf(today), 6) }],
    ['This month', monthOf(today)],
    ['Last month', monthOf(addDays(monthOf(today).from, -1))],
    ['This year', { from: `${today.slice(0, 4)}-01-01`, to: `${today.slice(0, 4)}-12-31` }],
  ];
  return (
    <div className="flex flex-wrap items-center gap-2">
      {presets.map(([label, preset]) => {
        const on = preset.from === range.from && preset.to === range.to;
        return (
          <button
            key={label} type="button" aria-pressed={on} onClick={() => onChange(preset)}
            className={`min-h-[44px] border px-4 ${on ? 'border-plum bg-plum text-white' : 'border-line bg-white hover:border-plum'}`}
          >
            {label}
          </button>
        );
      })}
      <Input type="date" aria-label="From" className="!w-auto" max={range.to} value={range.from} onChange={(e) => e.target.value && e.target.value <= range.to && onChange({ ...range, from: e.target.value })} />
      <span>to</span>
      <Input type="date" aria-label="Until" className="!w-auto" min={range.from} value={range.to} onChange={(e) => e.target.value >= range.from && onChange({ ...range, to: e.target.value })} />
    </div>
  );
}
