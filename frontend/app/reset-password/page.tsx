'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/auth';
import { Button, Card, Field, Input, Loading, Notice, Page } from '@/components/account/ui';
import { errorText } from '@/lib/salon';
import { supabase } from '@/lib/supabase';

// The link in the reset email logs the person in and brings them back here.
export default function ResetPasswordPage() {
  const { user, loading } = useAuth();
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  if (loading) return <Loading />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { error } = user
        ? await supabase().auth.updateUser({ password: value })
        : await supabase().auth.resetPasswordForEmail(value, {
            redirectTo: `${window.location.origin}/reset-password`,
          });
      if (error) throw error;
      setDone(true);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <Page title={user ? 'Password changed' : 'Check your email'} narrow>
        <Notice tone="success">
          {user
            ? <>Your new password is set. <Link href="/dashboard" className="underline">Go to your appointments</Link></>
            : `If ${value} has an account, we sent it a link to choose a new password.`}
        </Notice>
      </Page>
    );
  }

  return (
    <Page title={user ? 'Choose a new password' : 'Reset your password'} narrow>
      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Notice>{error}</Notice>
          {user ? (
            <Field label="New password" hint="At least 8 characters.">
              <Input
                key="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
            </Field>
          ) : (
            <Field label="Email">
              <Input
                key="email"
                type="email"
                autoComplete="email"
                required
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
            </Field>
          )}
          <Button type="submit" disabled={busy} className="w-full">
            {user ? 'Save password' : 'Send reset link'}
          </Button>
        </form>
      </Card>
    </Page>
  );
}
