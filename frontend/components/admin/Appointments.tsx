'use client';

import { useState } from 'react';
import { STATUS_LABELS } from '@/components/account/status';
import { Button, Card, Field, Input, Notice, inputClass } from '@/components/account/ui';
import { useLoad } from '@/hooks/useLoad';
import { addDays, dateIn, dayIn, money, timeIn } from '@/lib/format';
import {
  getStaffAppointments, getStats, setAppointmentStatus, type AppointmentStatus, type Settings,
} from '@/lib/salon';
import { useAction } from './useAction';

const NEXT: Record<AppointmentStatus, [AppointmentStatus, string][]> = {
  booked: [['completed', 'Done'], ['no_show', 'No-show'], ['cancelled', 'Cancel']],
  completed: [['booked', 'Undo']],
  no_show: [['booked', 'Undo']],
  cancelled: [['booked', 'Restore']],
};

export default function Appointments({ settings }: { settings: Settings }) {
  const { timezone, currency } = settings;
  const [from, setFrom] = useState(() => dayIn(new Date(), timezone));
  const [days, setDays] = useState(7);
  const { busy, error, run } = useAction();
  const stats = useLoad(getStats);
  const list = useLoad(async () => {
    // Fetch a day extra on each side, because the salon's day is not the UTC day.
    const rows = await getStaffAppointments(addDays(from, -1), addDays(from, days + 1));
    return rows.filter((a) => {
      const day = dayIn(new Date(a.starts_at), timezone);
      return day >= from && day < addDays(from, days);
    });
  }, `${from}/${days}`);

  const change = async (id: string, status: AppointmentStatus) => {
    if (await run(() => setAppointmentStatus(id, status))) {
      await Promise.all([list.reload(), stats.reload()]);
    }
  };

  const numbers = stats.data && [
    ['Today', stats.data.today],
    ['Upcoming', stats.data.upcoming],
    ['Customers', stats.data.customers],
    ['Earned this month', money(stats.data.month_revenue_cents, currency)],
  ];

  return (
    <>
      <Notice>{stats.error || list.error || error}</Notice>
      {numbers && (
        <dl className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {numbers.map(([label, value]) => (
            <div key={label} className="bg-white rounded-lg shadow p-6">
              <dt className="text-sm text-gray-600">{label}</dt>
              <dd className="text-3xl font-bold">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <Card title="Appointments">
        <div className="grid gap-4 sm:grid-cols-2 mb-4">
          <Field label="From">
            <Input type="date" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} />
          </Field>
          <Field label="Show">
            <select className={inputClass} value={days} onChange={(e) => setDays(Number(e.target.value))}>
              <option value={1}>One day</option>
              <option value={7}>One week</option>
              <option value={31}>One month</option>
            </select>
          </Field>
        </div>
        {list.data?.length === 0 && <p className="text-gray-600">No appointments in this period.</p>}
        <ul className="divide-y divide-gray-200">
          {list.data?.map((a) => (
            <li key={a.id} className="py-4 flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="font-semibold">
                  {dateIn(a.starts_at, timezone)}, {timeIn(a.starts_at, timezone)} to {timeIn(a.ends_at, timezone)}
                </p>
                <p>{a.service.name}, {money(a.price_cents, currency)}</p>
                <p className="text-gray-600">
                  {[a.customer.full_name, a.customer.phone, a.customer.email].filter(Boolean).join(' · ')}
                </p>
                {a.notes && <p className="mt-1 whitespace-pre-wrap">“{a.notes}”</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {a.status !== 'booked' && <span className="mr-2">{STATUS_LABELS[a.status]}</span>}
                {NEXT[a.status].map(([status, label]) => (
                  <Button
                    key={status}
                    variant={status === 'cancelled' ? 'danger' : 'secondary'}
                    disabled={busy}
                    onClick={() => change(a.id, status)}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
