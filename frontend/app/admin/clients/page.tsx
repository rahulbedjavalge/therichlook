'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { STATUS_LABELS } from '@/components/account/status';
import VisitDialog, { type Draft } from '@/components/admin/VisitDialog';
import { useSalon } from '@/components/admin/context';
import { Button, Check, ConfirmButton, Empty, Field, Heading, Input, LoadingRows, Modal, Notice, Panel, Stat, Stats } from '@/components/admin/ui';
import { checked, text, useAction } from '@/components/admin/useAction';
import { useLoad } from '@/hooks/useLoad';
import {
  deleteClient, getClient, isPaid, mergeClients, searchClients, type Client, type ClientSummary, type NoteKind, type Visit,
} from '@/lib/admin';
import { dateIn } from '@/lib/format';
import { must, serviceNames } from '@/lib/salon';
import { supabase } from '@/lib/supabase';

const NOTE_KINDS: Record<NoteKind, string> = { note: 'Note', formula: 'Colour formula', patch_test: 'Patch test' };

function NewClient({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { busy, error, run } = useAction();
  const save = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    run(async () => {
      const { id } = await must<{ id: string }>(
        supabase().from('clients')
          .insert({ full_name: text(form, 'name'), phone: text(form, 'phone'), email: text(form, 'email') })
          .select('id').single()
      );
      router.push(`/admin/clients?id=${id}`);
      onClose();
    });
  };
  return (
    <Modal title="New client" onClose={onClose}>
      <form onSubmit={save} className="space-y-5">
        <Field label="Full name"><Input name="name" required maxLength={120} /></Field>
        <Field label="Phone" hint="With the country code, such as +49, for WhatsApp reminders."><Input name="phone" type="tel" maxLength={40} /></Field>
        <Field label="Email"><Input name="email" type="email" /></Field>
        <Notice>{error}</Notice>
        <Button type="submit" busy={busy} failed={!!error}>Add client</Button>
      </form>
    </Modal>
  );
}

function MergeDialog({ client, onClose, onMerged }: { client: Client; onClose: () => void; onMerged: () => void }) {
  const [search, setSearch] = useState(client.full_name.split(' ')[0] ?? '');
  const [picked, setPicked] = useState<ClientSummary | null>(null);
  const found = useLoad(() => searchClients(search), search);
  const { busy, error, run } = useAction();
  return (
    <Modal title="Merge a duplicate" onClose={onClose}>
      <p>
        Choose the other entry for {client.full_name || client.email}. Its visits, payments and notes move here, and the
        other entry disappears. This can’t be undone.
      </p>
      <Input type="search" aria-label="Find the other entry" value={search} onChange={(e) => setSearch(e.target.value)} />
      <Notice>{error || found.error}</Notice>
      <ul className="divide-y divide-line">
        {found.data?.filter((c) => c.id !== client.id).slice(0, 10).map((c) => (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <span>
              <span className="block font-medium">{c.full_name || c.email}</span>
              <span className="block text-sm text-mute">{[c.phone, c.email, `${c.visits} visits`].filter(Boolean).join(' · ')}</span>
            </span>
            {picked?.id === c.id ? (
              <Button variant="danger" disabled={busy} onClick={async () => {
                if (await run(() => mergeClients(client.id, c.id))) onMerged();
              }}>
                Yes, merge
              </Button>
            ) : (
              <Button variant="secondary" onClick={() => setPicked(c)}>Merge this one</Button>
            )}
          </li>
        ))}
      </ul>
    </Modal>
  );
}

function ClientRecord({ id }: { id: string }) {
  const { settings, price, today } = useSalon();
  const router = useRouter();
  const { data, error, reload } = useLoad(() => getClient(id), id);
  const details = useAction();
  const notes = useAction();
  const removal = useAction();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [open, setOpen] = useState<Visit | null>(null);
  const [merging, setMerging] = useState(false);

  if (!data) return error ? <Notice>{error}</Notice> : <LoadingRows />;
  const { client, card, visits } = data;
  const done = visits.filter((v) => v.status === 'completed');
  const day = (iso: string) => dateIn(iso, settings.timezone);

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const person = { full_name: text(form, 'name'), phone: text(form, 'phone'), email: text(form, 'email') };
    const ok = await details.run(async () => {
      // With an online account, the person looks after their own name and contact details.
      if (!client.user_id) await must(supabase().from('clients').update(person).eq('id', id));
      await must(
        supabase().from('client_cards').upsert({
          client_id: id, birthday: text(form, 'birthday') || null, alerts: text(form, 'alerts'),
          preferences: text(form, 'preferences'), online_blocked: checked(form, 'blocked'),
        })
      );
    });
    if (ok) await reload();
  };

  const addNote = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const element = e.currentTarget;
    const form = new FormData(element);
    const ok = await notes.run(() =>
      must(supabase().from('client_notes').insert({ client_id: id, kind: text(form, 'kind'), body: text(form, 'body') }))
    );
    if (ok) {
      element.reset();
      await reload();
    }
  };

  return (
    <>
      <p><Link href="/admin/clients" className="link">All clients</Link></p>
      <Heading title={client.full_name || client.email || 'No name'}>
        <Button onClick={() => setDraft({ day: today, minute: 10 * 60, staffId: null, client: { ...client }, items: visits[0]?.items })}>
          Book
        </Button>
      </Heading>
      {card?.alerts && <Notice>Careful: {card.alerts}</Notice>}
      <Stats>
        <Stat label="Visits" value={done.length} hint={done[0] && `Last ${day(done[0].starts_at)}`} />
        <Stat label="Services so far" value={price(done.reduce((sum, v) => sum + v.price_cents, 0))} />
        <Stat label="No-shows" value={visits.filter((v) => v.status === 'no_show').length} />
        <Stat label="Client since" value={<span className="text-xl">{day(client.created_at)}</span>} hint={client.user_id ? 'Has an online account' : 'No online account'} />
      </Stats>

      <div className="grid items-start gap-6 xl:grid-cols-2 [&>*]:min-w-0">
        <Panel title="Details">
          <form key={id} onSubmit={save} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name"><Input name="name" maxLength={120} disabled={!!client.user_id} defaultValue={client.full_name} /></Field>
              <Field label="Phone"><Input name="phone" type="tel" maxLength={40} disabled={!!client.user_id} defaultValue={client.phone} /></Field>
              <Field label="Email"><Input name="email" type="email" disabled={!!client.user_id} defaultValue={client.email} /></Field>
              <Field label="Birthday"><Input name="birthday" type="date" max={today} defaultValue={card?.birthday ?? ''} /></Field>
            </div>
            {client.user_id && <p className="text-sm text-mute">They keep their name, phone and email up to date in their own account.</p>}
            <Field label="Careful with" hint="Allergies and sensitivities. Shown on every appointment.">
              <textarea name="alerts" rows={2} maxLength={1000} className="field" defaultValue={card?.alerts} />
            </Field>
            <Field label="Likes and preferences">
              <textarea name="preferences" rows={2} maxLength={2000} className="field" defaultValue={card?.preferences} />
            </Field>
            <Check name="blocked" label="Has to call to book" hint="Stops online booking, for example after several no-shows." defaultChecked={card?.online_blocked} />
            <Notice>{details.error}</Notice>
            {details.saved && <Notice tone="success">Saved.</Notice>}
            <Button type="submit" busy={details.busy} failed={!!details.error}>Save details</Button>
          </form>
        </Panel>

        <Panel title="Notes and formulas">
          <form onSubmit={addNote} className="space-y-3">
            <select name="kind" aria-label="Kind of note" className="field">
              {Object.entries(NOTE_KINDS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <textarea name="body" aria-label="Note" required maxLength={2000} rows={3} className="field" />
            <Notice>{notes.error}</Notice>
            <Button type="submit" variant="secondary" busy={notes.busy} failed={!!notes.error}>Add note</Button>
          </form>
          <ul className="mt-4 divide-y divide-line">
            {data.notes.map((n) => (
              <li key={n.id} className="py-3">
                <div className="flex items-center justify-between gap-3 text-sm text-mute">
                  <span>{NOTE_KINDS[n.kind]}, {day(n.created_at)}</span>
                  <button
                    type="button" className="link min-h-[32px]" disabled={notes.busy}
                    aria-label={`Delete ${NOTE_KINDS[n.kind].toLowerCase()} from ${day(n.created_at)}`}
                    onClick={async () => {
                      if (await notes.run(() => must(supabase().from('client_notes').delete().eq('id', n.id)))) await reload();
                    }}
                  >
                    Delete
                  </button>
                </div>
                <p className="whitespace-pre-wrap">{n.body}</p>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-mute">Only the salon sees these.</p>
        </Panel>
      </div>

      <Panel title="Appointments">
        {visits.length === 0 && <Empty>None yet.</Empty>}
        <ul className="divide-y divide-line">
          {visits.map((v) => (
            <li key={v.id}>
              <button type="button" onClick={() => setOpen(v)} className="flex w-full flex-wrap items-center justify-between gap-3 px-2 py-3 text-left hover:bg-powder-light">
                <span>
                  <span className="block font-medium">{day(v.starts_at)}</span>
                  <span className="block text-mute">{serviceNames(v)}{v.staff && `, with ${v.staff.name}`}</span>
                </span>
                <span className="flex items-center gap-3"><span className="tag">{isPaid(v) ? 'Paid' : STATUS_LABELS[v.status]}</span>{price(v.price_cents)}</span>
              </button>
            </li>
          ))}
        </ul>
      </Panel>

      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => setMerging(true)}>Merge a duplicate</Button>
        <ConfirmButton
          question="Delete this person and their notes? Upcoming appointments are cancelled. Payments stay in the reports without a name."
          yes="Delete"
          disabled={removal.busy}
          onConfirm={async () => {
            if (await removal.run(() => deleteClient(id))) router.replace('/admin/clients');
          }}
        >
          Delete client
        </ConfirmButton>
      </div>
      <Notice>{removal.error}</Notice>

      {merging && (
        <MergeDialog
          client={client}
          onClose={() => setMerging(false)}
          onMerged={() => {
            setMerging(false);
            reload();
          }}
        />
      )}
      {draft && <VisitDialog draft={draft} onClose={() => setDraft(null)} onChanged={reload} />}
      {open && <VisitDialog key={open.id} visit={open} onClose={() => setOpen(null)} onChanged={reload} />}
    </>
  );
}

function ClientList() {
  const { settings, price } = useSalon();
  const [typed, setTyped] = useState('');
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const { data, error } = useLoad(() => searchClients(search), search);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(typed), 250);
    return () => clearTimeout(timer);
  }, [typed]);

  return (
    <>
      <Heading title="Clients"><Button onClick={() => setAdding(true)}>New client</Button></Heading>
      <Input type="search" aria-label="Find a client" placeholder="Name, phone or email" className="max-w-md" value={typed} onChange={(e) => setTyped(e.target.value)} />
      <Notice>{error}</Notice>
      <Panel>
        {data?.length === 0 && <Empty>{search ? 'Nobody found.' : 'Clients appear here when they book or when you add them.'}</Empty>}
        <ul className="divide-y divide-line">
          {data?.map((c) => (
            <li key={c.id}>
              <Link href={`/admin/clients?id=${c.id}`} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-2 py-3 hover:bg-powder-light">
                <span>
                  <span className="block font-medium">{c.full_name || c.email || 'No name'}</span>
                  <span className="block text-sm text-mute">{[c.phone, c.email].filter(Boolean).join(' · ')}</span>
                  {c.alerts && <span className="block text-sm text-lacquer">Careful: {c.alerts}</span>}
                </span>
                <span className="text-sm text-mute sm:text-right">
                  <span className="block">
                    {c.visits} {c.visits === 1 ? 'visit' : 'visits'}, {price(c.spent_cents)}
                    {c.no_shows > 0 && `, ${c.no_shows} no-show${c.no_shows > 1 ? 's' : ''}`}
                  </span>
                  <span className="block">
                    {c.next_visit ? `Next ${dateIn(c.next_visit, settings.timezone)}` : c.last_visit && `Last ${dateIn(c.last_visit, settings.timezone)}`}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {data?.length === 100 && <p className="mt-3 text-sm text-mute">Showing 100. Search to find others.</p>}
      </Panel>
      {adding && <NewClient onClose={() => setAdding(false)} />}
    </>
  );
}

function Clients() {
  const id = useSearchParams().get('id');
  return id ? <ClientRecord key={id} id={id} /> : <ClientList />;
}

export default function ClientsPage() {
  return <Suspense><Clients /></Suspense>;
}
