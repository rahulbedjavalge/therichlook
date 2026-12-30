'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button, Input, Notice } from '@/components/account/ui';
import HoldButton from '@/components/motion/HoldButton';
import { SkeletonRows } from '@/components/motion/Skeleton';
import Switch from '@/components/motion/Switch';
import { uploadImage } from '@/lib/admin';
import { errorText } from '@/lib/salon';

export { Button, Field, Input, Notice } from '@/components/account/ui';

export function Heading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <h1 className="title-lg">{title}</h1>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Panel({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="border border-line bg-white p-5 sm:p-6">
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {title && <h2 className="title-md">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** Placeholder rows shown until the first data arrives. */
export function LoadingRows() {
  return (
    <div>
      <p role="status" className="sr-only">Loading…</p>
      <div aria-hidden className="border border-line bg-white px-5 sm:px-6"><SkeletonRows rows={6} /></div>
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-mute">{children}</p>;
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="border border-line bg-white p-5">
      <dt className="text-sm text-mute">{label}</dt>
      <dd className="mt-1 font-display text-3xl">{value}</dd>
      {hint && <dd className="mt-1 text-sm text-mute">{hint}</dd>}
    </div>
  );
}

export function Stats({ children }: { children: ReactNode }) {
  return <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">{children}</dl>;
}

export function Check({ label, hint, ...props }: {
  label: string;
  hint?: string;
  name?: string;
  defaultChecked?: boolean;
  checked?: boolean;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
  value?: string;
}) {
  return (
    <label className="flex min-h-[40px] items-start gap-3 py-1">
      <Switch {...props} />
      <span className="pt-0.5">
        {label}
        {hint && <span className="block text-sm text-mute">{hint}</span>}
      </span>
    </label>
  );
}

export function Modal({ title, wide, onClose, children }: {
  title: string;
  wide?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current!;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className={`drawer m-0 ml-auto h-[100dvh] max-h-none w-full bg-white p-0 text-plum backdrop:bg-plum/50 ${
        wide ? 'max-w-3xl' : 'max-w-xl'
      }`}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-white px-5 py-3 sm:px-8">
        <h2 className="title-md">{title}</h2>
        <button type="button" aria-label="Close" onClick={onClose} className="-mr-3 inline-flex h-12 w-12 items-center justify-center">
          <X aria-hidden />
        </button>
      </div>
      <div className="space-y-6 px-5 py-6 sm:px-8">{children}</div>
    </dialog>
  );
}

/** For something that cannot be taken back: hold it to confirm, or press it once to be asked. */
export function ConfirmButton({ question, yes, onConfirm, disabled, children }: {
  question: string;
  yes: string;
  onConfirm: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <HoldButton
        disabled={disabled}
        onTap={() => setAsking(true)}
        onConfirm={onConfirm}
        className="btn-secondary !border-lacquer !px-5 !text-lacquer hover:!bg-lacquer/5"
      >
        {children}
      </HoldButton>
    );
  }
  return (
    <div role="group" aria-label={question} className="flex flex-wrap items-center gap-2 bg-powder-light p-3">
      <span className="mr-1">{question}</span>
      <Button
        variant="danger"
        disabled={disabled}
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
      >
        {yes}
      </Button>
      <Button variant="secondary" onClick={() => setAsking(false)}>No</Button>
    </div>
  );
}

/** A photo that can be uploaded, or given as an address. The form reads it from `name`. */
export function ImageField({ name, label, value: initial = '', required }: {
  name: string;
  label: string;
  value?: string;
  required?: boolean;
}) {
  const [value, setValue] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      setValue(await uploadImage(file));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex items-center gap-4">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="h-20 w-20 shrink-0 bg-powder object-cover" />
        ) : (
          <span className="flex h-20 w-20 shrink-0 items-center justify-center bg-powder text-sm text-mute">No photo</span>
        )}
        <div className="flex flex-wrap gap-2">
          <label className="btn-secondary cursor-pointer !px-5 focus-within:outline focus-within:outline-2 focus-within:outline-lacquer">
            {busy ? 'Uploading…' : 'Upload a photo'}
            <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={pick} />
          </label>
          {value && !required && <Button variant="secondary" onClick={() => setValue('')}>Remove</Button>}
        </div>
      </div>
      <Input
        name={name}
        aria-label={`${label}: address`}
        placeholder="Or paste a picture's address"
        className="mt-3"
        required={required}
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      {error && <div className="mt-2"><Notice>{error}</Notice></div>}
    </div>
  );
}
