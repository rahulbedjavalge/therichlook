'use client';

import { useState } from 'react';
import { useSalon } from '@/components/admin/context';
import { Button, Check, ConfirmButton, Empty, Field, Heading, Input, Modal, Notice, Panel } from '@/components/admin/ui';
import { cents, checked, number, text, useAction } from '@/components/admin/useAction';
import { useLoad } from '@/hooks/useLoad';
import { getProducts, type Product } from '@/lib/admin';
import { must } from '@/lib/salon';
import { supabase } from '@/lib/supabase';

function ProductDialog({ product, onClose, onSaved }: { product?: Product; onClose: () => void; onSaved: () => void }) {
  const { settings } = useSalon();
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
      name: text(form, 'name'), price_cents: cents(form, 'price'), cost_cents: cents(form, 'cost'),
      stock: number(form, 'stock'), low_stock: number(form, 'low'), active: checked(form, 'active'),
    };
    finish(await run(() =>
      must(product
        ? supabase().from('products').update(values).eq('id', product.id)
        : supabase().from('products').insert(values))
    ));
  };

  return (
    <Modal title={product ? 'Edit product' : 'New product'} onClose={onClose}>
      <form onSubmit={save} className="space-y-5">
        <Field label="Name"><Input name="name" required maxLength={120} defaultValue={product?.name} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={`Selling price (${settings.currency})`}>
            <Input name="price" type="number" min={0} step="0.01" required defaultValue={product && product.price_cents / 100} />
          </Field>
          <Field label={`What you pay for it (${settings.currency})`}>
            <Input name="cost" type="number" min={0} step="0.01" required defaultValue={(product?.cost_cents ?? 0) / 100} />
          </Field>
          <Field label="In stock"><Input name="stock" type="number" required defaultValue={product?.stock ?? 0} /></Field>
          <Field label="Warn me at" hint="Today shows it when stock is this low.">
            <Input name="low" type="number" min={0} required defaultValue={product?.low_stock ?? 2} />
          </Field>
        </div>
        <Check name="active" label="For sale" defaultChecked={product?.active ?? true} />
        <Notice>{error}</Notice>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" busy={busy} failed={!!error}>Save</Button>
          {product && (
            <ConfirmButton
              question="Delete this product? Past sales keep it." yes="Delete" disabled={busy}
              onConfirm={async () => finish(await run(() => must(supabase().from('products').delete().eq('id', product.id))))}
            >
              Delete
            </ConfirmButton>
          )}
        </div>
      </form>
    </Modal>
  );
}

export default function ProductsPage() {
  const { price } = useSalon();
  const { data, error, reload } = useLoad(getProducts);
  const [open, setOpen] = useState<Product | 'new' | null>(null);

  return (
    <>
      <Heading title="Products"><Button onClick={() => setOpen('new')}>New product</Button></Heading>
      <Notice>{error}</Notice>
      <Panel>
        {data?.length === 0 && <Empty>Add the products you sell, and checkout will keep count of the stock.</Empty>}
        <ul className="divide-y divide-line">
          {data?.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => setOpen(p)} className="flex w-full flex-wrap items-center justify-between gap-4 px-2 py-3 text-left hover:bg-powder-light">
                <span>
                  <span className="block font-medium">{p.name}</span>
                  <span className={`block text-sm ${p.active && p.stock <= p.low_stock ? 'text-lacquer' : 'text-mute'}`}>
                    {p.stock} in stock{p.active && p.stock <= p.low_stock && ', running low'}
                  </span>
                </span>
                <span className="flex items-center gap-3">
                  {!p.active && <span className="tag">Not for sale</span>}
                  <span className="font-display text-xl">{price(p.price_cents)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Panel>
      {open && <ProductDialog product={open === 'new' ? undefined : open} onClose={() => setOpen(null)} onSaved={reload} />}
    </>
  );
}
