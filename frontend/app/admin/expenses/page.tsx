'use client';

import { useState } from 'react';
import RangePicker, { monthOf } from '@/components/admin/RangePicker';
import { useSalon } from '@/components/admin/context';
import { Button, ConfirmButton, Empty, Field, Heading, Input, Notice, Panel } from '@/components/admin/ui';
import { cents, text, useAction } from '@/components/admin/useAction';
import { useLoad } from '@/hooks/useLoad';
import { getExpenses } from '@/lib/admin';
import { shortDay } from '@/lib/format';
import { must } from '@/lib/salon';
import { supabase } from '@/lib/supabase';

const CATEGORIES = ['Rent', 'Wages', 'Supplies', 'Products', 'Electricity and water', 'Marketing', 'Equipment', 'Taxes and fees'];

export default function ExpensesPage() {
  const { settings, today, price } = useSalon();
  const [range, setRange] = useState(() => monthOf(today));
  const { data, error, reload } = useLoad(() => getExpenses(range.from, range.to), `${range.from}/${range.to}`);
  const action = useAction();

  const add = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const element = e.currentTarget;
    const form = new FormData(element);
    const ok = await action.run(() =>
      must(supabase().from('expenses').insert({
        day: text(form, 'day'), category: text(form, 'category'), amount_cents: cents(form, 'amount'), note: text(form, 'note'),
      }))
    );
    if (ok) {
      element.reset();
      await reload();
    }
  };

  return (
    <>
      <Heading title="Expenses" />
      <Panel title="Add an expense">
        <form onSubmit={add} className="grid items-end gap-4 sm:grid-cols-2 xl:grid-cols-[10rem_1fr_9rem_1.4fr_auto]">
          <Field label="Day"><Input name="day" type="date" required defaultValue={today} /></Field>
          <Field label="For">
            <Input name="category" list="expense-categories" required maxLength={60} />
            <datalist id="expense-categories">{CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
          </Field>
          <Field label={`Amount (${settings.currency})`}><Input name="amount" type="number" min={0.01} step="0.01" required /></Field>
          <Field label="Note"><Input name="note" maxLength={300} /></Field>
          <Button type="submit" busy={action.busy} failed={!!action.error}>Add</Button>
        </form>
      </Panel>
      <RangePicker range={range} onChange={setRange} />
      <Notice>{error || action.error}</Notice>
      <Panel title={data ? `Total ${price(data.reduce((sum, x) => sum + x.amount_cents, 0))}` : undefined}>
        {data?.length === 0 && <Empty>No expenses in this period.</Empty>}
        <ul className="divide-y divide-line">
          {data?.map((x) => (
            <li key={x.id} className="flex flex-wrap items-center justify-between gap-4 py-3">
              <span>
                <span className="block font-medium">{x.category}</span>
                <span className="block text-mute">{shortDay(x.day)}{x.note && `, ${x.note}`}</span>
              </span>
              <span className="flex flex-wrap items-center gap-4">
                <span className="font-display text-xl">{price(x.amount_cents)}</span>
                <ConfirmButton
                  question="Delete this expense?" yes="Delete" disabled={action.busy}
                  onConfirm={async () => {
                    if (await action.run(() => must(supabase().from('expenses').delete().eq('id', x.id)))) await reload();
                  }}
                >
                  Delete
                </ConfirmButton>
              </span>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
