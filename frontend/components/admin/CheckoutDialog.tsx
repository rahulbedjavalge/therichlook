'use client';

import { useState } from 'react';
import { useLoad } from '@/hooks/useLoad';
import { PAY_METHODS, checkout, getProducts, type Client, type PayMethod, type SaleLine, type Visit } from '@/lib/admin';
import ClientPicker from './ClientPicker';
import { useSalon } from './context';
import { Button, Field, Input, Modal, Notice } from './ui';
import { useAction } from './useAction';

interface Line extends Omit<SaleLine, 'unit_cents'> {
  key: number;
  /** As typed, in whole units of the currency. */
  amount: string;
}

let nextKey = 0;
const toCents = (value: string) => Math.round((Number(value) || 0) * 100);

/** Takes a payment for a visit, or sells something without one. */
export default function CheckoutDialog({ visit, onClose, onDone }: {
  visit?: Visit;
  onClose: () => void;
  onDone: () => void;
}) {
  const { services, staff, settings, price } = useSalon();
  const products = useLoad(getProducts);
  const { busy, error, run } = useAction();
  const [client, setClient] = useState<Client | null>(visit?.client ?? null);
  const [lines, setLines] = useState<Line[]>(() =>
    (visit?.items ?? []).map((i) => ({
      key: nextKey++, kind: 'service', service_id: i.service_id, product_id: null, staff_id: visit!.staff_id,
      name: i.name, amount: String(i.price_cents / 100), quantity: 1,
    }))
  );
  const [discount, setDiscount] = useState('');
  const [tip, setTip] = useState('');
  const [method, setMethod] = useState<PayMethod>('cash');

  const subtotal = lines.reduce((sum, l) => sum + toCents(l.amount) * l.quantity, 0);
  const discountCents = toCents(discount);
  const total = subtotal - discountCents + toCents(tip);

  const add = (value: string) => {
    const [kind, id] = value.split(':');
    const source = kind === 'service'
      ? services.find((s) => s.id === id)
      : products.data?.find((p) => p.id === id);
    if (!source) return;
    setLines([...lines, {
      key: nextKey++, kind: kind as Line['kind'], name: source.name, amount: String(source.price_cents / 100), quantity: 1,
      service_id: kind === 'service' ? id : null, product_id: kind === 'product' ? id : null,
      staff_id: visit?.staff_id ?? null,
    }]);
  };
  const change = (key: number, values: Partial<Line>) =>
    setLines(lines.map((l) => (l.key === key ? { ...l, ...values } : l)));

  const pay = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await run(() =>
      checkout({
        visitId: visit?.id ?? null,
        clientId: client?.id ?? null,
        lines: lines.map(({ key: _key, amount, ...line }) => ({ ...line, unit_cents: toCents(amount) })),
        discountCents,
        tipCents: toCents(tip),
        method,
      })
    );
    if (ok) onDone();
  };

  return (
    <Modal title={visit ? 'Checkout' : 'New sale'} wide onClose={onClose}>
      <form onSubmit={pay} className="space-y-6">
        {visit ? (
          <p>{visit.client?.full_name || 'Walk-in'}</p>
        ) : (
          <ClientPicker client={client} onChange={setClient} />
        )}

        <ul className="divide-y divide-line border-y border-line">
          {lines.map((l) => (
            <li key={l.key} className="grid grid-cols-2 items-end gap-3 py-4 sm:grid-cols-[1.4fr_5.5rem_7rem_1.2fr_auto]">
              <p className="col-span-2 self-center font-medium sm:col-span-1">{l.name}</p>
              <Field label="Quantity">
                <Input
                  type="number" min={1} max={999} required value={l.quantity || ''}
                  onChange={(e) => change(l.key, { quantity: Math.floor(Number(e.target.value)) })}
                />
              </Field>
              <Field label={`Price (${settings.currency})`}>
                <Input
                  type="number" min={0} step="0.01" required value={l.amount}
                  onChange={(e) => change(l.key, { amount: e.target.value })}
                />
              </Field>
              <Field label="By">
                <select className="field" value={l.staff_id ?? ''} onChange={(e) => change(l.key, { staff_id: e.target.value || null })}>
                  <option value="">Nobody</option>
                  {staff.filter((m) => m.active || m.id === l.staff_id).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </Field>
              <Button variant="secondary" aria-label={`Remove ${l.name}`} onClick={() => setLines(lines.filter((o) => o.key !== l.key))}>
                Remove
              </Button>
            </li>
          ))}
          {lines.length === 0 && <li className="py-4 text-mute">Nothing added yet.</li>}
        </ul>

        <Field label="Add a service or product">
          <select className="field" value="" onChange={(e) => add(e.target.value)}>
            <option value="">Choose…</option>
            <optgroup label="Products">
              {products.data?.filter((p) => p.active).map((p) => (
                <option key={p.id} value={`product:${p.id}`}>{p.name}, {price(p.price_cents)} ({p.stock} left)</option>
              ))}
            </optgroup>
            <optgroup label="Services">
              {services.filter((s) => s.active).map((s) => (
                <option key={s.id} value={`service:${s.id}`}>{s.name}, {price(s.price_cents)}</option>
              ))}
            </optgroup>
          </select>
        </Field>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={`Discount (${settings.currency})`}>
            <Input type="number" min={0} max={subtotal / 100} step="0.01" value={discount} onChange={(e) => setDiscount(e.target.value)} />
          </Field>
          <Field label={`Tip (${settings.currency})`}>
            <Input type="number" min={0} step="0.01" value={tip} onChange={(e) => setTip(e.target.value)} />
          </Field>
          <Field label="Paid by">
            <select className="field" value={method} onChange={(e) => setMethod(e.target.value as PayMethod)}>
              {Object.entries(PAY_METHODS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </Field>
        </div>

        <Notice>{error || products.error}</Notice>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="font-display text-3xl">Total {price(Math.max(0, total))}</p>
          <Button type="submit" busy={busy} failed={!!error} disabled={lines.length === 0}>Record payment</Button>
        </div>
        <p className="text-sm text-mute">
          Take the money on your own card reader or till first. This records it and does not charge a card.
        </p>
      </form>
    </Modal>
  );
}
