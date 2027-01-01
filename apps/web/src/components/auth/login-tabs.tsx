'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Input, Label } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Phone, KeyRound } from 'lucide-react';

type Tab = 'password' | 'otp';

export function LoginTabs({ callbackUrl }: { callbackUrl: string }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('otp');

  return (
    <div className="mt-8">
      <div className="mb-4 grid grid-cols-2 border border-ivory-300">
        <TabBtn active={tab === 'otp'} onClick={() => setTab('otp')}><Phone className="h-3.5 w-3.5" />OTP</TabBtn>
        <TabBtn active={tab === 'password'} onClick={() => setTab('password')}><KeyRound className="h-3.5 w-3.5" />Password</TabBtn>
      </div>

      {tab === 'password' && <PasswordForm callbackUrl={callbackUrl} />}
      {tab === 'otp' && <OtpForm onSignedIn={() => router.push(callbackUrl)} />}

      <p className="mt-6 text-center text-xs text-ink-700">
        New here?{' '}
        <a href={`/register?callbackUrl=${encodeURIComponent(callbackUrl)}`} className="font-semibold text-maroon-600 underline">
          Create an account
        </a>
      </p>
    </div>
  );
}

function TabBtn({ active, children, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { active: boolean }) {
  return (
    <button
      type="button"
      {...rest}
      className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors ${
        active ? 'bg-maroon-600 text-ivory-100' : 'bg-ivory-50 text-ink-800 hover:bg-ivory-200'
      }`}
    >
      {children}
    </button>
  );
}

function PasswordForm({ callbackUrl }: { callbackUrl: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setErr(null);
        const f = e.currentTarget as HTMLFormElement;
        const data = new FormData(f);
        const res = await signIn('credentials', {
          email: data.get('email'),
          password: data.get('password'),
          redirect: false,
          callbackUrl,
        });
        if (res?.ok) window.location.href = callbackUrl;
        else {
          setErr('Invalid credentials');
          setBusy(false);
        }
      }}
      className="space-y-4"
    >
      <div><Label>Email</Label><Input type="email" name="email" required /></div>
      <div>
        <Label>Password</Label>
        <Input type="password" name="password" required minLength={8} />
      </div>
      {err && <p className="text-xs text-red-600">{err}</p>}
      <Button type="submit" variant="primary" disabled={busy} className="w-full">
        {busy ? 'Signing in…' : 'Sign in'}
      </Button>
    </form>
  );
}

function OtpForm({ onSignedIn }: { onSignedIn: () => void }) {
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [stage, setStage] = useState<'send' | 'verify'>('send');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setMsg(null);
        try {
          if (stage === 'send') {
            const res = await fetch('/api/auth/otp', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ identifier, purpose: 'LOGIN' }),
            });
            if (!res.ok) {
              const data = await res.json().catch(() => null);
              throw new Error(data?.error ?? 'Could not send the code. Please try again.');
            }
            setStage('verify');
            setMsg(`We sent a 6-digit code to ${identifier}`);
          } else {
            const res = await signIn('otp', { identifier, code, redirect: false });
            if (res?.ok) onSignedIn();
            else throw new Error('Incorrect or expired code');
          }
        } catch (e) {
          setMsg(e instanceof Error ? e.message : 'Something went wrong');
        } finally {
          setBusy(false);
        }
      }}
      className="space-y-4"
    >
      <div>
        <Label>Mobile number or email</Label>
        <Input
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          placeholder="9876543210 or your@email.com"
          required
        />
      </div>
      {stage === 'verify' && (
        <div>
          <Label>6-digit code</Label>
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            inputMode="numeric"
            maxLength={6}
            placeholder="______"
            className="text-center font-mono text-lg tracking-[0.5em]"
            required
          />
        </div>
      )}
      {msg && <p className="text-xs text-ink-700">{msg}</p>}
      <Button type="submit" variant="primary" disabled={busy} className="w-full">
        {busy ? 'Please wait…' : stage === 'send' ? 'Send code' : 'Verify & sign in'}
      </Button>
      {stage === 'verify' && (
        <button
          type="button"
          onClick={() => setStage('send')}
          className="w-full text-xs text-ink-500 underline"
        >
          Use a different number
        </button>
      )}
    </form>
  );
}
