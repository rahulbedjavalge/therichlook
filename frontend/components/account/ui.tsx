import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';

export const inputClass =
  'w-full px-4 py-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-amber-500 outline-none';

export function Page({ title, intro, narrow, children }: {
  title: string;
  intro?: ReactNode;
  narrow?: boolean;
  children: ReactNode;
}) {
  return (
    <main className="min-h-screen bg-gray-50 py-12 px-4">
      <div className={`mx-auto ${narrow ? 'max-w-md' : 'max-w-5xl'}`}>
        <h1 className="text-4xl font-bold mb-2">{title}</h1>
        {intro && <p className="text-gray-600">{intro}</p>}
        <div className="mt-8 space-y-8">{children}</div>
      </div>
    </main>
  );
}

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="bg-white rounded-lg shadow p-6">
      {title && <h2 className="text-xl font-bold mb-4">{title}</h2>}
      {children}
    </section>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-gray-700 mb-1">{label}</span>
      {children}
      {hint && <span className="block text-sm text-gray-500 mt-1">{hint}</span>}
    </label>
  );
}

export function Input({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${inputClass} ${className}`} {...props} />;
}

const BUTTONS = {
  primary: 'px-6 py-3 bg-amber-600 text-white font-semibold hover:bg-amber-700',
  secondary: 'px-4 py-2 border border-gray-300 bg-white hover:bg-gray-50',
  danger: 'px-4 py-2 border border-red-300 text-red-700 bg-white hover:bg-red-50',
};

export function Button({ variant = 'primary', className = '', type = 'button', ...props }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof BUTTONS }) {
  return (
    <button
      type={type}
      className={`rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${BUTTONS[variant]} ${className}`}
      {...props}
    />
  );
}

export function Notice({ tone = 'error', children }: { tone?: 'error' | 'success' | 'info'; children: ReactNode }) {
  if (!children) return null;
  const tones = {
    error: 'bg-red-50 text-red-800',
    success: 'bg-green-50 text-green-800',
    info: 'bg-amber-50 text-amber-900',
  };
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`p-4 rounded-lg ${tones[tone]}`}>
      {children}
    </div>
  );
}

export function Loading() {
  return <p role="status" className="min-h-[40vh] flex items-center justify-center text-gray-600">Loading…</p>;
}
