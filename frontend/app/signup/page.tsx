'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/auth';
import { Button, Card, Field, Input, Loading, Notice, Page } from '@/components/account/ui';
import { safeNext } from '@/lib/format';
import { errorText } from '@/lib/salon';

function SignupForm() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState(false);
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'));
  const { user, signup } = useAuth();

  useEffect(() => {
    if (user) router.replace(next);
  }, [user, next, router]);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [key]: e.target.value });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      setConfirmEmail(await signup({ ...form, next }));
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  if (confirmEmail) {
    return (
      <Page title="Check your email" narrow>
        <Notice tone="success">
          We sent a link to {form.email}. Open it to confirm your account and carry on.
        </Notice>
      </Page>
    );
  }

  return (
    <Page title="Create an account" narrow>
      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Notice>{error}</Notice>
          <Field label="Full name">
            <Input autoComplete="name" required maxLength={120} value={form.name} onChange={set('name')} />
          </Field>
          <Field label="Email">
            <Input type="email" autoComplete="email" required value={form.email} onChange={set('email')} />
          </Field>
          <Field label="Phone" hint="So the salon can reach you about an appointment.">
            <Input type="tel" autoComplete="tel" required maxLength={40} value={form.phone} onChange={set('phone')} />
          </Field>
          <Field label="Password" hint="At least 8 characters.">
            <Input
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={form.password}
              onChange={set('password')}
            />
          </Field>
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? 'Creating your account…' : 'Create account'}
          </Button>
        </form>
        <p className="mt-6 text-center">
          Already have an account?{' '}
          <Link href={`/login?next=${encodeURIComponent(next)}`} className="underline">Log in</Link>
        </p>
      </Card>
    </Page>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<Loading />}>
      <SignupForm />
    </Suspense>
  );
}
