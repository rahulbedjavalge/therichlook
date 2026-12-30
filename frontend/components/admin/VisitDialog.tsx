'use client';

import { useState } from 'react';
import Link from 'next/link';
import { STATUS_LABELS } from '@/components/account/status';
import {
  CONFLICT, isPaid, saveVisit, setVisitStatus, type Client, type Visit, type VisitItem,
} from '@/lib/admin';
import { addDays, clock, dateIn, dayIn, duration, minuteIn, momentAt, timeIn } from '@/lib/format';
import { SalonError, serviceNames, type AppointmentStatus } from '@/lib/salon';
import CheckoutDialog from './CheckoutDialog';
import ClientPicker from './ClientPicker';
import ReminderLinks from './ReminderLinks';
import { useSalon } from './context';
import { Button, Field, Input, Modal, Notice } from './ui';
import { useAction } from './useAction';

export interface Draft {
  day: string;
  minute: number;
  staffId: string | null;
  client?: Client | null;
  items?: VisitItem[];
}

interface Item extends Omit<VisitItem, 'price_cents'> {
  key: number;
  amount: string;
}

let nextKey = 0;
const toItem = ({ price_cents, service_id, name, duration_min }: VisitItem): Item => ({
  key: nextKey++, service_id, name, duration_min, amount: String(price_cents / 100),
});

const CAN_EDIT: AppointmentStatus[] = ['booked', 'arrived'];

/** Creates a visit from a draft, or shows and changes an existing one. */
export default function VisitDialog({ visit, draft, onClose, onChanged }: {
  visit?: Visit;
  draft?: Draft;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { services, categories, staff, staffServices, settings, price } = useSalon();
  const { timezone, currency } = settings;
  const [client, setClient] = useState<(Client & { alerts?: string }) | null>(
    visit?.client ? { ...visit.client, alerts: visit.client.card?.alerts } : draft?.client ?? null
  );
  const [items, setItems] = useState<Item[]>(() =>
    [...(visit?.items ?? [])].sort((a, b) => a.position - b.position).map(toItem)
      .concat((draft?.items ?? []).map(toItem))
  );
  const [staffId, setStaffId] = useState(visit ? visit.staff_id ?? '' : draft?.staffId ?? '');
  const [day, setDay] = useState(visit ? dayIn(new Date(visit.starts_at), timezone) : draft!.day);
  const [time, setTime] = useState(clock(visit ? minuteIn(visit.starts_at, timezone) : draft!.minute));
  const [notes, setNotes] = useState(visit?.notes ?? '');
  const [conflict, setConflict] = useState('');
  const [paying, setPaying] = useState(false);
  const [rebook, setRebook] = useState<Draft | null>(null);
  const { busy, error, run } = useAction();

  const editable = !visit || CAN_EDIT.includes(visit.status);
  const paid = !!visit && isPaid(visit);
  const minutes = items.reduce((sum, i) => sum + (i.duration_min || 0), 0);
  const total = items.reduce((sum, i) => sum + Math.round((Number(i.amount) || 0) * 100), 0);
  const cannotDo = staffId
    ? items.filter((i) => i.service_id && !staffServices.some((x) => x.staff_id === staffId && x.service_id === i.service_id))
    : [];

  const change = (key: number, values: Partial<Item>) =>
    setItems(items.map((i) => (i.key === key ? { ...i, ...values } : i)));

  const submit = async (force: boolean) => {
    let clash = false;
    setConflict('');
    const ok = await run(async () => {
      try {
        await saveVisit({
          id: visit?.id ?? null,
          clientId: client?.id ?? null,
          staffId: staffId || null,
          startsAt: momentAt(day, time, timezone),
          notes: notes.trim(),
          items: items.map(({ service_id, name, duration_min, amount }) => ({
            service_id, name, duration_min, price_cents: Math.round(Number(amount) * 100),
          })),
        }, force);
      } catch (err) {
        if (!(err instanceof SalonError && err.code === CONFLICT)) throw err;
        clash = true;
        setConflict(err.message);
      }
    });
    if (ok && !clash) {
      onChanged();
      onClose();
    }
  };

  const setStatus = async (status: AppointmentStatus) => {
    if (await run(() => setVisitStatus(visit!.id, status))) {
      onChanged();
      onClose();
    }
  };

  if (paying) {
    return (
      <CheckoutDialog
        visit={visit}
        onClose={() => setPaying(false)}
        onDone={() => {
          onChanged();
          onClose();
        }}
      />
    );
  }
  if (rebook) return <VisitDialog key="rebook" draft={rebook} onClose={onClose} onChanged={onChanged} />;

  const bookAgain = () =>
    setRebook({
      day: addDays(dayIn(new Date(visit!.starts_at), timezone), 28),
      minute: minuteIn(visit!.starts_at, timezone),
      staffId: visit!.staff_id,
      client: visit!.client,
      items: visit!.items,
    });

  return (
    <Modal title={visit ? 'Appointment' : 'New appointment'} wide onClose={onClose}>
      {visit && (
        <div className="space-y-4 border-b border-line pb-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="tag">{STATUS_LABELS[visit.status]}</span>
            {paid && <span className="tag">Paid</span>}
            <span className="tag">{visit.source === 'online' ? 'Booked online' : 'Booked by the salon'}</span>
            {visit.staff_chosen && <span className="tag">Asked for {visit.staff?.name}</span>}
          </div>
          <div className="flex flex-wrap gap-2">
            {!paid && ['booked', 'arrived', 'completed'].includes(visit.status) && (
              <Button onClick={() => setPaying(true)}>Checkout</Button>
            )}
            {visit.status === 'booked' && (
              <>
                <Button variant="secondary" disabled={busy} onClick={() => setStatus('arrived')}>Arrived</Button>
                <Button variant="secondary" disabled={busy} onClick={() => setStatus('no_show')}>No-show</Button>
                <Button variant="danger" disabled={busy} onClick={() => setStatus('cancelled')}>Cancel it</Button>
              </>
            )}
            {!paid && visit.status !== 'booked' && (
              <Button variant="secondary" disabled={busy} onClick={() => setStatus('booked')}>Back to booked</Button>
            )}
            <Button variant="secondary" onClick={bookAgain}>Book again</Button>
          </div>
          {visit.client && (
            <p>
              <Link href={`/admin/clients?id=${visit.client.id}`} className="link">Open {visit.client.full_name || 'client'}’s record</Link>
            </p>
          )}
          {visit.status === 'booked' && visit.client && (
            <div className="flex flex-wrap items-center gap-x-4">
              <span className="text-mute">Send a reminder:</span>
              <ReminderLinks visit={visit} onSent={onChanged} />
            </div>
          )}
        </div>
      )}

      {editable ? (
        <form
          className="space-y-6"
          onSubmit={(e) => {
            e.preventDefault();
            submit(false);
          }}
        >
          <ClientPicker client={client} onChange={setClient} />

          <div>
            <span className="label">Services</span>
            <ul className="divide-y divide-line border-y border-line">
              {items.map((i) => (
                <li key={i.key} className="grid grid-cols-2 items-end gap-3 py-3 sm:grid-cols-[1.6fr_7rem_7rem_auto]">
                  <p className="col-span-2 self-center font-medium sm:col-span-1">{i.name}</p>
                  <Field label="Minutes">
                    <Input
                      type="number" min={5} max={600} required value={i.duration_min || ''}
                      onChange={(e) => change(i.key, { duration_min: Math.floor(Number(e.target.value)) })}
                    />
                  </Field>
                  <Field label={`Price (${currency})`}>
                    <Input
                      type="number" min={0} step="0.01" required value={i.amount}
                      onChange={(e) => change(i.key, { amount: e.target.value })}
                    />
                  </Field>
                  <Button variant="secondary" aria-label={`Remove ${i.name}`} onClick={() => setItems(items.filter((o) => o.key !== i.key))}>
                    Remove
                  </Button>
                </li>
              ))}
            </ul>
            <select
              className="field mt-3"
              aria-label="Add a service"
              value=""
              onChange={(e) => {
                const s = services.find((o) => o.id === e.target.value);
                if (s) setItems([...items, toItem({ ...s, service_id: s.id })]);
              }}
            >
              <option value="">Add a service…</option>
              {[...categories, null].map((c) => {
                const inside = services.filter((s) => s.active && s.category_slug === (c?.slug ?? null));
                return inside.length > 0 && (
                  <optgroup key={c?.slug ?? 'other'} label={c?.name ?? 'Other'}>
                    {inside.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}, {price(s.price_cents)}, {duration(s.duration_min)}</option>
                    ))}
                  </optgroup>
                );
              })}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="With">
              <select className="field" value={staffId} onChange={(e) => setStaffId(e.target.value)}>
                <option value="">Nobody yet</option>
                {staff.filter((m) => m.active || m.id === staffId).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </Field>
            <Field label="Day"><Input type="date" required value={day} onChange={(e) => setDay(e.target.value)} /></Field>
            <Field label="Time"><Input type="time" required step={300} value={time} onChange={(e) => setTime(e.target.value)} /></Field>
          </div>
          {cannotDo.length > 0 && (
            <Notice tone="success">
              {staff.find((m) => m.id === staffId)?.name} isn’t set up for {cannotDo.map((i) => i.name).join(' and ')}. You can still save.
            </Notice>
          )}
          <Field label="Notes from or for the client" hint="The client can see these when logged in.">
            <textarea className="field" rows={2} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>

          <Notice>{error}</Notice>
          {conflict && (
            <div role="alert" className="notice space-y-3">
              <p>{conflict}</p>
              <Button variant="secondary" disabled={busy} onClick={() => submit(true)}>Book anyway</Button>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p>{duration(minutes) || 'No services yet'}, <span className="font-display text-2xl">{price(total)}</span></p>
            <Button type="submit" busy={busy} failed={!!error} disabled={items.length === 0}>{visit ? 'Save changes' : 'Save appointment'}</Button>
          </div>
        </form>
      ) : (
        <div className="space-y-2">
          <Notice>{error}</Notice>
          <p className="font-medium">{visit!.client?.full_name || 'Walk-in'}</p>
          <p>{serviceNames(visit!)}, {price(visit!.price_cents)}</p>
          <p>{dateIn(visit!.starts_at, timezone)}, {timeIn(visit!.starts_at, timezone)}{visit!.staff && `, with ${visit!.staff.name}`}</p>
          {visit!.notes && <p className="whitespace-pre-wrap text-mute">{visit!.notes}</p>}
        </div>
      )}
    </Modal>
  );
}
