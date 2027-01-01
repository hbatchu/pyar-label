'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { Input, Label } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export default function RegisterPage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const data = new FormData(e.currentTarget);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(data)),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? 'Could not create account');
      await signIn('credentials', {
        email: data.get('email'),
        password: data.get('password'),
        redirect: false,
      });
      // Return to where they started (e.g. /giveaway#enter, /checkout). Same-site paths only.
      const next = new URLSearchParams(window.location.search).get('callbackUrl') ?? '';
      router.push(/^\/(?![/\\])/.test(next) ? next : '/account');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Something went wrong');
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="text-center font-display text-3xl text-maroon-600">Create your account</h1>
      <p className="mt-1 text-center text-sm text-ink-700">Join PYAR in under a minute.</p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <div>
          <Label>Full name</Label>
          <Input name="name" required minLength={2} />
        </div>
        <div>
          <Label>Email</Label>
          <Input name="email" type="email" required />
        </div>
        <div>
          <Label>Mobile</Label>
          <Input name="phone" type="tel" maxLength={10} required pattern="[6-9][0-9]{9}" />
        </div>
        <div>
          <Label>Password</Label>
          <Input name="password" type="password" required minLength={8} />
        </div>
        {err && <p className="text-xs text-red-600">{err}</p>}
        <Button type="submit" variant="primary" disabled={busy} className="w-full">
          {busy ? 'Creating…' : 'Create account'}
        </Button>
      </form>
    </>
  );
}
