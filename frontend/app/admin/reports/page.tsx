'use client';

import { useState, type ReactNode } from 'react';
import RangePicker, { monthOf } from '@/components/admin/RangePicker';
import RevenueChart from '@/components/admin/RevenueChart';
import { useSalon } from '@/components/admin/context';
import { Button, Empty, Heading, Notice, Panel, Stat, Stats } from '@/components/admin/ui';
import { useLoad } from '@/hooks/useLoad';
import { PAY_METHODS, getReport, type Report } from '@/lib/admin';

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  if (!rows.length) return <Empty>Nothing in this period.</Empty>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead>
          <tr>{head.map((h, i) => <th key={h} className={`py-2 font-medium ${i ? 'pl-4 text-right' : ''}`}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} className="border-t border-line">
              {row.map((cell, i) => <td key={i} className={`py-2 ${i ? 'pl-4 text-right tabular-nums' : ''}`}>{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** One file with every figure, for the bookkeeper. */
function download(report: Report, from: string, to: string, currency: string) {
  const amount = (value: number) => (value / 100).toFixed(2);
  // A leading = + - or @ would run as a formula in a spreadsheet.
  const cell = (value: string | number) => {
    const text = String(value);
    const safe = typeof value === 'string' && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
    return `"${safe.replaceAll('"', '""')}"`;
  };
  const rows: (string | number)[][] = [
    ['Section', 'Name', 'Count', `Amount (${currency})`],
    ['Total', 'Revenue', report.sales, amount(report.revenue_cents)],
    ['Total', 'Discounts given', '', amount(report.discount_cents)],
    ['Total', 'Tips', '', amount(report.tips_cents)],
    ['Total', 'Expenses', '', amount(report.expenses_cents)],
    ...report.by_day.map((d) => ['Day', d.day, '', amount(d.cents)]),
    ...report.by_item.map((i) => [i.kind === 'service' ? 'Service' : 'Product', i.name, i.quantity, amount(i.cents)]),
    ...report.by_staff.map((s) => ['Team', s.name, s.sales, amount(s.cents)]),
    ...report.by_staff.map((s) => ['Commission', s.name, '', amount(s.commission_cents)]),
    ...report.by_method.map((m) => ['Paid by (with tips)', PAY_METHODS[m.method], m.sales, amount(m.cents)]),
    ...report.by_expense.map((x) => ['Expense', x.category, '', amount(x.cents)]),
  ];
  const url = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `salon-report-${from}-to-${to}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ReportsPage() {
  const { settings, today, price } = useSalon();
  const [range, setRange] = useState(() => monthOf(today));
  const { data: r, error } = useLoad(() => getReport(range.from, range.to), `${range.from}/${range.to}`);
  const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : 'None yet');
  const services = r?.by_item.filter((i) => i.kind === 'service') ?? [];
  const products = r?.by_item.filter((i) => i.kind === 'product') ?? [];
  const clients = r ? r.new_clients + r.returning_clients : 0;

  return (
    <>
      <Heading title="Reports">
        <Button variant="secondary" disabled={!r} onClick={() => download(r!, range.from, range.to, settings.currency)}>Download as CSV</Button>
      </Heading>
      <RangePicker range={range} onChange={setRange} />
      <Notice>{error}</Notice>
      {r && (
        <>
          <Stats>
            <Stat label="Revenue" value={price(r.revenue_cents)} hint={`${r.sales} payments, before tips`} />
            <Stat label="Expenses" value={price(r.expenses_cents)} />
            <Stat label="Left after expenses" value={price(r.revenue_cents - r.expenses_cents)} />
            <Stat label="Average payment" value={r.sales ? price(Math.round(r.revenue_cents / r.sales)) : 'None yet'} />
            <Stat label="Time booked" value={percent(r.booked_minutes, r.open_minutes)} hint="of the team’s working hours" />
            <Stat label="No-shows" value={percent(r.no_shows, r.completed + r.no_shows)} hint={`${r.no_shows} missed, ${r.cancelled} cancelled`} />
            <Stat label="Booked online" value={percent(r.online, r.visits)} hint={`${r.visits} appointments in all`} />
            <Stat label="Coming back" value={percent(r.returning_clients, clients)} hint={`${r.new_clients} new, ${r.returning_clients} returning`} />
          </Stats>
          <Panel title="Revenue over time"><RevenueChart days={r.by_day} /></Panel>
          <div className="grid items-start gap-6 xl:grid-cols-2 [&>*]:min-w-0">
            <Panel title="Services"><Table head={['Service', 'Sold', 'Revenue']} rows={services.map((i) => [i.name, i.quantity, price(i.cents)])} /></Panel>
            <Panel title="Team">
              <Table head={['Name', 'Payments', 'Revenue', 'Commission']} rows={r.by_staff.map((s) => [s.name, s.sales, price(s.cents), price(s.commission_cents)])} />
              {r.tips_cents > 0 && <p className="mt-3 text-sm text-mute">Tips came to {price(r.tips_cents)}.</p>}
            </Panel>
            <Panel title="Products"><Table head={['Product', 'Sold', 'Revenue']} rows={products.map((i) => [i.name, i.quantity, price(i.cents)])} /></Panel>
            <Panel title="How people paid"><Table head={['Method', 'Payments', 'With tips']} rows={r.by_method.map((m) => [PAY_METHODS[m.method], m.sales, price(m.cents)])} /></Panel>
            <Panel title="Expenses"><Table head={['For', 'Amount']} rows={r.by_expense.map((x) => [x.category, price(x.cents)])} /></Panel>
          </div>
        </>
      )}
    </>
  );
}
