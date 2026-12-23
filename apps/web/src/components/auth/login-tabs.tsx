'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Input, Label } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Mail, Phone, KeyRound } from 'lucide-react';

type Tab = 'password' | 'otp' | 'magic';

export function LoginTabs({ callbackUrl }: { callbackUrl: string }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('otp');

  return (
    <div className="mt-8">
      {/* Google */}
      <Button
        type="button"
        variant="secondary"
        className="w-full"
        onClick={() => signIn('google', { callbackUrl })}
      >
        <GoogleIcon className="h-4 w-4" />
        <span>Continue with Google</span>
      </Button>

      <div className="my-6 flex items-center gap-3 text-xs text-ink-500">
        <span className="h-px flex-1 bg-ivory-300" />
        OR
        <span className="h-px flex-1 bg-ivory-300" />
      </div>

      <div className="mb-4 grid grid-cols-3 border border-ivory-300">
        <TabBtn active={tab === 'otp'} onClick={() => setTab('otp')}><Phone className="h-3.5 w-3.5" />OTP</TabBtn>
        <TabBtn active={tab === 'magic'} onClick={() => setTab('magic')}><Mail className="h-3.5 w-3.5" />Magic link</TabBtn>
        <TabBtn active={tab === 'password'} onClick={() => setTab('password')}><KeyRound className="h-3.5 w-3.5" />Password</TabBtn>
      </div>

      {tab === 'password' && <PasswordForm callbackUrl={callbackUrl} />}
      {tab === 'otp' && <OtpForm onSignedIn={() => router.push(callbackUrl)} />}
      {tab === 'magic' && <MagicForm />}

      <p className="mt-6 text-center text-xs text-ink-700">
        New here?{' '}
        <a href="/register" className="font-semibold text-maroon-600 underline">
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

function MagicForm() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  if (sent) return <p className="text-center text-sm text-ink-700">Check your inbox — the link is on its way.</p>;
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const res = await signIn('email', { email, redirect: false });
        setBusy(false);
        if (res?.ok) setSent(true);
      }}
      className="space-y-4"
    >
      <div>
        <Label>Email</Label>
        <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <Button type="submit" variant="primary" disabled={busy} className="w-full">
        {busy ? 'Sending…' : 'Email me a sign-in link'}
      </Button>
    </form>
  );
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.4-.4-3.5z"/>
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.6 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6 29.3 4 24 4 16.3 4 9.6 8.5 6.3 14.7z"/>
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-1.9 13.4-5.1l-6.2-5.2C29.3 35 26.8 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.5 16.2 44 24 44z"/>
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.5l6.2 5.2C40.7 36 44 30.5 44 24c0-1.2-.1-2.4-.4-3.5z"/>
    </svg>
  );
}
