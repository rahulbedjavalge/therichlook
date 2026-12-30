import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';
import PageShell from '@/components/site/PageShell';
import PageTitle from '@/components/ui/PageTitle';
import ProgressButton from '@/components/motion/ProgressButton';
import { Skeleton, SkeletonRows } from '@/components/motion/Skeleton';

export function Page({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <PageShell>
      <PageTitle title={title}>{intro}</PageTitle>
      <div className="handoff-content wrap space-y-8 py-12 sm:py-16">{children}</div>
    </PageShell>
  );
}

/** A short form or message beside a picture, for logging in and similar pages. */
export function FormPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <PageShell>
      <div className="grid lg:min-h-[calc(100vh-5rem)] lg:grid-cols-2">
        <div className="mx-auto w-full max-w-lg space-y-8 px-5 py-14 sm:px-8 sm:py-20">
          <h1 className="title-lg">{title}</h1>
          {children}
        </div>
        <div
          aria-hidden="true"
          className="hidden bg-powder bg-cover bg-center lg:block"
          style={{ backgroundImage: 'url(/images/studies/raven.webp)' }}
        />
      </div>
    </PageShell>
  );
}

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="panel">
      {title && <h2 className="title-md mb-5">{title}</h2>}
      {children}
    </section>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-2 block text-sm text-mute">{hint}</span>}
    </label>
  );
}

export function Input({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`field ${className}`} {...props} />;
}

const BUTTONS = {
  primary: 'btn-primary',
  secondary: 'btn-secondary !px-5',
  danger: 'btn-secondary !px-5 !border-lacquer !text-lacquer hover:!bg-lacquer hover:!text-white',
};

/** With `busy`, the button shows progress while the request runs and a tick when it worked. */
export function Button({ variant = 'primary', className = '', type = 'button', busy, failed, ...props }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof BUTTONS; busy?: boolean; failed?: boolean }) {
  const style = `${BUTTONS[variant]} ${className}`;
  if (busy !== undefined) return <ProgressButton type={type} busy={busy} failed={failed} className={style} {...props} />;
  return <button type={type} className={style} {...props} />;
}

export function Notice({ tone = 'error', children }: { tone?: 'error' | 'success'; children: ReactNode }) {
  if (!children) return null;
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`notice ${tone === 'error' ? 'text-lacquer-dark' : ''}`}>
      {children}
    </div>
  );
}

export function Loading() {
  return (
    <PageShell>
      <p role="status" className="sr-only">Loading…</p>
      <div aria-hidden className="bg-powder">
        <div className="wrap py-14 sm:py-20">
          <Skeleton className="h-14 w-3/5 !bg-white/60 sm:h-16" />
        </div>
      </div>
      <div aria-hidden className="wrap min-h-[60vh] py-12 sm:py-16">
        <SkeletonRows rows={5} />
      </div>
    </PageShell>
  );
}
