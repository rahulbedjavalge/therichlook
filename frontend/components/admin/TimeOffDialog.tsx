'use client';

import { dayIn, momentAt, timeIn } from '@/lib/format';
import { must } from '@/lib/salon';
import type { TimeOff } from '@/lib/admin';
import { supabase } from '@/lib/supabase';
import { useSalon } from './context';
import { Button, Check, ConfirmButton, Field, Input, Modal, Notice } from './ui';
import { text, useAction } from './useAction';

/** Blocks time for breaks, holidays and errands. Nobody can book it online. */
export default function TimeOffDialog({ off, day, onClose, onChanged }: {
  off?: TimeOff;
  day: string;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { staff, settings } = useSalon();
  const { timezone } = settings;
  const { busy, error, run } = useAction();
  const finish = () => {
    onChanged();
    onClose();
  };

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const who = off ? [off.staff_id] : form.getAll('staff').map(String);
    const ok = await run(async () => {
      if (!who.length) throw new Error('Choose at least one person.');
      const values = {
        starts_at: momentAt(text(form, 'from-day'), text(form, 'from-time'), timezone),
        ends_at: momentAt(text(form, 'to-day'), text(form, 'to-time'), timezone),
        reason: text(form, 'reason'),
      };
      if (values.ends_at <= values.starts_at) throw new Error('The end must be after the start.');
      await must(
        off
          ? supabase().from('time_off').update(values).eq('id', off.id)
          : supabase().from('time_off').insert(who.map((staff_id) => ({ ...values, staff_id })))
      );
    });
    if (ok) finish();
  };

  const value = (iso: string | undefined, fallback: string) => ({
    day: iso ? dayIn(new Date(iso), timezone) : day,
    time: iso ? timeIn(iso, timezone) : fallback,
  });
  const from = value(off?.starts_at, '12:00');
  const to = value(off?.ends_at, '13:00');

  return (
    <Modal title={off ? 'Time off' : 'Block time'} onClose={onClose}>
      <form onSubmit={save} className="space-y-5">
        {off ? (
          <p className="font-medium">{staff.find((m) => m.id === off.staff_id)?.name}</p>
        ) : (
          <fieldset>
            <legend className="label">For</legend>
            {staff.filter((m) => m.active).map((m) => <Check key={m.id} name="staff" value={m.id} label={m.name} />)}
          </fieldset>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="From"><Input type="date" name="from-day" required defaultValue={from.day} /></Field>
          <Field label="Time"><Input type="time" name="from-time" required defaultValue={from.time} /></Field>
          <Field label="Until"><Input type="date" name="to-day" required defaultValue={to.day} /></Field>
          <Field label="Time"><Input type="time" name="to-time" required defaultValue={to.time} /></Field>
        </div>
        <Field label="Reason (only the salon sees it)">
          <Input name="reason" maxLength={200} placeholder="Lunch, holiday, training…" defaultValue={off?.reason} />
        </Field>
        <Notice>{error}</Notice>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" busy={busy} failed={!!error}>Save</Button>
          {off && (
            <ConfirmButton
              question="Remove this time off?"
              yes="Remove"
              disabled={busy}
              onConfirm={async () => {
                if (await run(() => must(supabase().from('time_off').delete().eq('id', off.id)))) finish();
              }}
            >
              Remove
            </ConfirmButton>
          )}
        </div>
        <p className="text-sm text-mute">Appointments that are already booked stay where they are.</p>
      </form>
    </Modal>
  );
}
