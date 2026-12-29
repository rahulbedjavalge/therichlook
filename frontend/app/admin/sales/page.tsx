'use client';

import { useState } from 'react';
import CheckoutDialog from '@/components/admin/CheckoutDialog';
import RangePicker from '@/components/admin/RangePicker';
import { useSalon } from '@/components/admin/context';
import { Button, ConfirmButton, Empty, Heading, Notice, Panel, Stat, Stats } from '@/components/admin/ui';
import { useAction } from '@/components/admin/useAction';
import { useLoad } from '@/hooks/useLoad';
import { PAY_METHODS, getSales, voidSale, type PayMethod } from '@/lib/admin';
import { addDays, dateIn, momentAt, timeIn } from '@/lib/format';

export default function SalesPage() {
  const { settings, today, price } = useSalon();
  const { timezone } = settings;
  const [range, setRange] = useState({ from: today, to: today });
  const [selling, setSelling] = useState(false);
  const { data, error, reload } = useLoad(
    () => getSales(momentAt(range.from, '00:00', timezone), momentAt(addDays(range.to, 1), '00:00', timezone)),
    `${range.from}/${range.to}`
  );
  const { busy, error: undoError, run } = useAction();
  const valid = data?.filter((s) => !s.voided_at) ?? [];
  const paidOf = (s: (typeof valid)[number]) => s.subtotal_cents - s.discount_cents + s.tip_cents;
  const by = (method: PayMethod) => valid.filter((s) => s.method === method).reduce((sum, s) => sum + paidOf(s), 0);

  return (
    <>
      <Heading title="Sales"><Button onClick={() => setSelling(true)}>New sale</Button></Heading>
      <RangePicker range={range} onChange={setRange} />
      <Notice>{error || undoError}</Notice>
      <Stats>
        {(Object.keys(PAY_METHODS) as PayMethod[]).map((m) => (
          <Stat key={m} label={PAY_METHODS[m]} value={price(by(m))} hint="tips included" />
        ))}
      </Stats>
      <Panel>
        {data?.length === 0 && <Empty>No payments in this period.</Empty>}
        <ul className="divide-y divide-line">
          {data?.map((s) => (
            <li key={s.id} className={`flex flex-wrap items-center justify-between gap-4 py-3 ${s.voided_at ? 'text-mute' : ''}`}>
              <div>
                <p className="font-medium">{dateIn(s.created_at, timezone)}, {timeIn(s.created_at, timezone)}, {s.client?.full_name || 'Walk-in'}</p>
                <p className="text-mute">
                  {s.items.map((i) => `${i.quantity > 1 ? `${i.quantity} × ` : ''}${i.name}${i.staff ? ` (${i.staff.name})` : ''}`).join(', ')}
                </p>
                <p className="text-sm text-mute">
                  {[PAY_METHODS[s.method], s.discount_cents > 0 && `${price(s.discount_cents)} discount`, s.tip_cents > 0 && `${price(s.tip_cents)} tip`].filter(Boolean).join(', ')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <span className={`font-display text-xl ${s.voided_at ? 'line-through' : ''}`}>{price(paidOf(s))}</span>
                {s.voided_at ? (
                  <span className="tag">Undone</span>
                ) : (
                  <ConfirmButton
                    question="Undo this payment? Products go back into stock." yes="Undo" disabled={busy}
                    onConfirm={async () => {
                      if (await run(() => voidSale(s.id))) await reload();
                    }}
                  >
                    Undo
                  </ConfirmButton>
                )}
              </div>
            </li>
          ))}
        </ul>
      </Panel>
      {selling && (
        <CheckoutDialog
          onClose={() => setSelling(false)}
          onDone={() => {
            setSelling(false);
            reload();
          }}
        />
      )}
    </>
  );
}
