'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/auth';
import { Button, Field, Input, Loading, Notice, FormPage } from '@/components/account/ui';
import { safeNext } from '@/lib/format';
import { errorText } from '@/lib/salon';

function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'));
  const { user, login } = useAuth();

  useEffect(() => {
    if (user) router.replace(next);
  }, [user, next, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <FormPage title="Log in">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Notice>{error}</Notice>
          <Field label="Email">
            <Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Password">
            <Input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <Button type="submit" busy={busy} failed={!!error} className="w-full">
            {busy ? 'Logging in…' : 'Log in'}
          </Button>
        </form>
        <p className="mt-6 text-center">
          <Link href="/reset-password" className="link">Forgot your password?</Link>
        </p>
        <p className="mt-2 text-center">
          New here?{' '}
          <Link href={`/signup?next=${encodeURIComponent(next)}`} className="link">Create an account</Link>
        </p>
    </FormPage>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<Loading />}>
      <LoginForm />
    </Suspense>
  );
}
