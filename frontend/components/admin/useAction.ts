import { useState } from 'react';
import { errorText } from '@/lib/salon';

/** Runs a change, then reports whether it worked. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError('');
    setSaved(false);
    try {
      await action();
      setSaved(true);
      return true;
    } catch (err) {
      setError(errorText(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  return { busy, error, saved, run };
}

export const text = (form: FormData, name: string) => String(form.get(name) ?? '').trim();
export const number = (form: FormData, name: string) => Number(form.get(name));
export const cents = (form: FormData, name: string) => Math.round(number(form, name) * 100);
export const checked = (form: FormData, name: string) => form.get(name) === 'on';
