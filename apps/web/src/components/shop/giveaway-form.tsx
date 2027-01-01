'use client';

import { useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { Camera, Check, Instagram, Lock, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AuthGateModal } from '@/components/shop/auth-gate';
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from '@/lib/brand';

const field =
  'mt-1 block w-full border border-ivory-400 bg-white px-3 py-2.5 text-base focus:border-maroon-600 focus:outline-none';
const labelCls = 'block text-sm font-medium text-ink-800';
const MAX_BYTES = 8 * 1024 * 1024;
const RETURN_TO = '/giveaway#enter';

/**
 * #WearPyar entry form. Entrants must be signed in and follow our Instagram.
 * Posts multipart to /api/giveaway.
 */
export function GiveawayForm({ monthLabel, closing }: { monthLabel: string; closing: string }) {
  const { data: session, status } = useSession();
  const fileRef = useRef<HTMLInputElement>(null);
  const [gateOpen, setGateOpen] = useState(false);
  const [followed, setFollowed] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    setError(null);
    if (!f) return setPreview(null);
    if (f.size > MAX_BYTES) {
      e.target.value = '';
      setPreview(null);
      return setError('That photo is larger than 8 MB — please choose a smaller one.');
    }
    setPreview(URL.createObjectURL(f));
  }

  function clearPhoto() {
    if (fileRef.current) fileRef.current.value = '';
    setPreview(null);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!fileRef.current?.files?.[0]) return setError('Please add a photo of your PYAR look.');
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/giveaway', { method: 'POST', body: new FormData(e.currentTarget) });
      const json = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setGateOpen(true);
        throw new Error('Your session has ended — please sign in again.');
      }
      if (!res.ok) throw new Error(json.error ?? 'Could not send your entry. Please try again.');
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send your entry. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (status === 'loading') {
    return <div className="h-64 animate-pulse border border-ivory-300 bg-ivory-50" aria-busy="true" aria-label="Loading entry form" />;
  }

  if (status !== 'authenticated') {
    return (
      <div className="border border-ivory-300 bg-ivory-50 p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-gold-300 bg-white text-maroon-600">
          <Lock className="h-6 w-6" strokeWidth={1.5} />
        </div>
        <p className="font-display text-2xl text-ink-900">Sign in to enter</p>
        <p className="mx-auto mt-2 max-w-md text-ink-700">
          The contest is for PYAR members. Sign in or create a free account in under a minute — your entry, results and
          ₹100 thank-you code are all linked to it.
        </p>
        <Button type="button" variant="primary" className="mt-6" onClick={() => setGateOpen(true)}>
          Sign in or create account
        </Button>
        <AuthGateModal open={gateOpen} onClose={() => setGateOpen(false)} callbackUrl={RETURN_TO} />
      </div>
    );
  }

  if (done) {
    return (
      <div role="status" className="border border-gold-300 bg-ivory-50 p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-maroon-600 text-ivory-100">
          <Check className="h-7 w-7" />
        </div>
        <p className="font-display text-3xl text-maroon-600">You&rsquo;re in!</p>
        <p className="mx-auto mt-2 max-w-md text-ink-700">
          Your {monthLabel} entry has been received and a confirmation is on its way to your inbox. Entries close on{' '}
          {closing}; we&rsquo;ll email you the results — with ₹100 off as a thank-you for taking part.
        </p>
        <p className="mx-auto mt-3 max-w-md text-sm text-ink-700">
          Stay following <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-maroon-600 underline">@{INSTAGRAM_HANDLE}</a> — we check before announcing winners.
        </p>
      </div>
    );
  }

  return (
    <>
    <form onSubmit={onSubmit} className="space-y-6 border border-ivory-300 bg-ivory-50 p-6 md:p-8">
      {/* Step 1 — follow */}
      <div className={`rounded-lg border p-5 ${followed ? 'border-green-300 bg-green-50' : 'border-gold-300 bg-white'}`}>
        <p className="text-xs font-semibold uppercase tracking-widest text-gold-500">Step 1</p>
        <p className="mt-1 font-display text-xl text-ink-900">Follow us on Instagram</p>
        <p className="mt-1 text-sm text-ink-700">
          Following <strong>@{INSTAGRAM_HANDLE}</strong> is required to enter. We check every winner before announcing.
        </p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 bg-maroon-600 px-5 py-3 text-sm font-semibold uppercase tracking-widest text-ivory-100 transition-colors hover:bg-maroon-700"
          >
            <Instagram className="h-4 w-4" /> Follow @{INSTAGRAM_HANDLE}
          </a>
          <label className="flex items-start gap-3 text-sm text-ink-800">
            <input
              name="follows"
              type="checkbox"
              required
              checked={followed}
              onChange={(e) => setFollowed(e.target.checked)}
              className="mt-0.5 h-5 w-5 flex-shrink-0 accent-maroon-600"
            />
            <span>I follow @{INSTAGRAM_HANDLE}</span>
          </label>
        </div>
      </div>

      {/* Step 2 — entry */}
      <fieldset disabled={!followed} className="space-y-5 disabled:opacity-50">
        <legend className="text-xs font-semibold uppercase tracking-widest text-gold-500">Step 2 · Your entry</legend>

        <div>
          <span className={labelCls}>Your photo *</span>
          {preview ? (
            <div className="relative mt-2 w-40 overflow-hidden border border-ivory-300 bg-ivory-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="Your selected photo" className="aspect-[3/4] w-full object-cover" />
              <button
                type="button"
                onClick={clearPhoto}
                aria-label="Remove photo"
                className="absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-ink-900/70 text-white hover:bg-ink-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="mt-2 flex w-full flex-col items-center justify-center gap-2 border-2 border-dashed border-gold-300 bg-white px-4 py-10 text-maroon-600 transition-colors hover:border-maroon-600 hover:bg-ivory-100"
            >
              <Camera className="h-8 w-8" strokeWidth={1.5} />
              <span className="font-medium">Add your PYAR look</span>
              <span className="text-xs text-ink-500">JPG, PNG or WebP · up to 8&nbsp;MB</span>
            </button>
          )}
          <input ref={fileRef} type="file" name="photo" accept="image/jpeg,image/png,image/webp,image/avif" className="hidden" onChange={onPick} />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className={labelCls}>
            Your name *
            <input name="name" required minLength={2} maxLength={80} autoComplete="name" defaultValue={session.user?.name ?? ''} className={field} />
          </label>
          <label className={labelCls}>
            Email *
            <input name="email" type="email" required maxLength={160} autoComplete="email" defaultValue={session.user?.email ?? ''} className={field} />
            <span className="mt-1 block text-xs font-normal text-ink-500">We&rsquo;ll send results and your thank-you code here.</span>
          </label>
          <label className={labelCls}>
            Your Instagram handle *
            <input name="instagram" required maxLength={60} placeholder="@yourhandle" autoCapitalize="none" autoCorrect="off" className={field} />
            <span className="mt-1 block text-xs font-normal text-ink-500">The account that follows us — we use it to verify winners.</span>
          </label>
          <label className={labelCls}>
            Mobile (optional)
            <input name="phone" type="tel" inputMode="numeric" maxLength={14} autoComplete="tel" placeholder="10-digit number" className={field} />
          </label>
        </div>

        <label className={labelCls}>
          Tell us about your look (optional)
          <textarea
            name="caption"
            maxLength={500}
            rows={3}
            placeholder="Which PYAR piece are you wearing, and how did you style it?"
            className={field}
          />
        </label>

        <div className="space-y-3 text-sm text-ink-800">
          <label className="flex items-start gap-3">
            <input name="rules" type="checkbox" required className="mt-0.5 h-5 w-5 flex-shrink-0 accent-maroon-600" />
            <span>
              I&rsquo;m 18 or older, this is my own photo, and I agree to the <a href="#rules" className="text-maroon-600 underline underline-offset-2">contest rules</a> —
              including PYAR featuring my photo on its website and social media with credit.
            </span>
          </label>
          <label className="flex items-start gap-3">
            <input name="marketing" type="checkbox" className="mt-0.5 h-5 w-5 flex-shrink-0 accent-maroon-600" />
            <span>Send me new arrivals and offers by email (optional).</span>
          </label>
        </div>

        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

        <Button type="submit" variant="primary" disabled={busy || !followed} className="w-full sm:w-auto">
          {busy ? 'Sending your entry…' : 'Enter the contest'}
        </Button>
      </fieldset>
      {!followed && <p className="-mt-2 text-sm text-ink-700">Follow us and tick the box in step 1 to continue.</p>}
    </form>
    {/* Outside the form: the login popup has its own form. */}
    <AuthGateModal open={gateOpen} onClose={() => setGateOpen(false)} callbackUrl={RETURN_TO} />
    </>
  );
}
