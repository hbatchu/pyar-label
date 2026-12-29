'use client';

import { useState } from 'react';
import { signIn, getSession } from 'next-auth/react';
import { Input, Label } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

const ADMIN_ROLES = ['ADMIN', 'SUPERADMIN', 'STAFF'];

/**
 * Admin sign-in — email + password only. Google / OTP / magic-link are
 * deliberately not offered here; they are for the customer /login page.
 */
export function AdminLoginForm({ callbackUrl }: { callbackUrl: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const data = new FormData(e.currentTarget);
    try {
      const res = await signIn('credentials', {
        email: String(data.get('email') ?? '').trim(),
        password: String(data.get('password') ?? ''),
        redirect: false,
      });
      if (!res?.ok) {
        setErr('Invalid email or password');
        setBusy(false);
        return;
      }
      // Only staff/admins may enter the admin area.
      const session = await getSession();
      if (!session?.user || !ADMIN_ROLES.includes(session.user.role as string)) {
        setErr('This account does not have admin access.');
        setBusy(false);
        return;
      }
      window.location.href = callbackUrl;
    } catch {
      setErr('Something went wrong. Please try again.');
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-8 space-y-4">
      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" name="email" autoComplete="username" required />
      </div>
      <div>
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type="password"
          name="password"
          autoComplete="current-password"
          required
          minLength={8}
        />
      </div>
      {err && <p className="text-xs text-red-600">{err}</p>}
      <Button type="submit" variant="primary" disabled={busy} className="w-full">
        {busy ? 'Signing in…' : 'Sign in'}
      </Button>
    </form>
  );
}
