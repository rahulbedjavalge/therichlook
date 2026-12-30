'use client';

import { useState } from 'react';
import { useSalon } from '@/components/admin/context';
import { Button, Check, ConfirmButton, Empty, Field, Heading, ImageField, Input, Modal, Notice, Panel } from '@/components/admin/ui';
import { checked, number, text, useAction } from '@/components/admin/useAction';
import { useLoad } from '@/hooks/useLoad';
import { getPortfolio, type PortfolioItem } from '@/lib/admin';
import { must } from '@/lib/salon';
import { supabase } from '@/lib/supabase';

function PhotoDialog({ photo, order, onClose, onSaved }: {
  photo?: PortfolioItem;
  order: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { services } = useSalon();
  const { busy, error, run } = useAction();
  const finish = (ok: boolean) => {
    if (!ok) return;
    onSaved();
    onClose();
  };

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const values = {
      title: text(form, 'title'), kind: text(form, 'kind'), note: text(form, 'note'), image_url: text(form, 'image'),
      alt: text(form, 'alt'), service_slug: text(form, 'service') || null, sort_order: number(form, 'sort'),
      active: checked(form, 'active'),
    };
    finish(await run(() =>
      must(photo
        ? supabase().from('portfolio_items').update(values).eq('id', photo.id)
        : supabase().from('portfolio_items').insert(values))
    ));
  };

  return (
    <Modal title={photo ? 'Edit photo' : 'New photo'} onClose={onClose}>
      <form onSubmit={save} className="space-y-5">
        <ImageField name="image" label="Photo" required value={photo?.image_url} />
        <p className="text-sm text-mute">Ask your client before you show a photo of them.</p>
        <Field label="Title"><Input name="title" required maxLength={120} defaultValue={photo?.title} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Kind">
            <Input name="kind" list="kinds" placeholder="Colour" defaultValue={photo?.kind} />
            <datalist id="kinds">{['Colour', 'Cut', 'Styling', 'Nails', 'Beard', 'Skin'].map((k) => <option key={k} value={k} />)}</datalist>
          </Field>
          <Field label="Position in the gallery" hint="Lower comes first.">
            <Input name="sort" type="number" required defaultValue={photo?.sort_order ?? order} />
          </Field>
        </div>
        <Field label="Note"><Input name="note" defaultValue={photo?.note} /></Field>
        <Field label="What the photo shows" hint="Read out to people who can’t see it.">
          <Input name="alt" defaultValue={photo?.alt} />
        </Field>
        <Field label="Service to book for this look">
          <select name="service" className="field" defaultValue={photo?.service_slug ?? ''}>
            <option value="">None</option>
            {services.map((s) => <option key={s.id} value={s.slug}>{s.name}</option>)}
          </select>
        </Field>
        <Check name="active" label="On the website" defaultChecked={photo?.active ?? true} />
        <Notice>{error}</Notice>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" busy={busy} failed={!!error}>Save</Button>
          {photo && (
            <ConfirmButton
              question="Delete this photo from the gallery?" yes="Delete" disabled={busy}
              onConfirm={async () => finish(await run(() => must(supabase().from('portfolio_items').delete().eq('id', photo.id))))}
            >
              Delete
            </ConfirmButton>
          )}
        </div>
      </form>
    </Modal>
  );
}

export default function GalleryPage() {
  const { data, error, reload } = useLoad(getPortfolio);
  const [open, setOpen] = useState<PortfolioItem | 'new' | null>(null);

  return (
    <>
      <Heading title="Gallery"><Button disabled={!data} onClick={() => setOpen('new')}>New photo</Button></Heading>
      <Notice>{error}</Notice>
      <Panel>
        {data?.length === 0 && <Empty>Add photos of your work. They appear in the portfolio on the website.</Empty>}
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {data?.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => setOpen(p)} className="group block w-full text-left">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.image_url} alt={p.alt} loading="lazy" className={`aspect-[4/5] w-full bg-powder object-cover ${p.active ? '' : 'opacity-40'}`} />
                <span className="mt-2 block font-medium group-hover:text-lacquer">{p.title}</span>
                <span className="block text-sm text-mute">{p.active ? p.kind : 'Hidden'}</span>
              </button>
            </li>
          ))}
        </ul>
      </Panel>
      {open && (
        <PhotoDialog
          photo={open === 'new' ? undefined : open}
          order={Math.max(0, ...(data ?? []).map((p) => p.sort_order)) + 10}
          onClose={() => setOpen(null)}
          onSaved={reload}
        />
      )}
    </>
  );
}
