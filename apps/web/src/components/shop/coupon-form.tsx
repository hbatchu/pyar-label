'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Tag, X } from 'lucide-react';

export function CouponForm({
  appliedCode,
  appliedLabel,
  initialError,
}: {
  appliedCode?: string | null;
  appliedLabel?: string | null;
  initialError?: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | undefined>(initialError);
  const [busy, setBusy] = useState(false);
  const [, startTransition] = useTransition();

  async function apply(e: React.FormEvent) {
    e.preventDefault();
    const code = value.trim();
    if (!code) return;
    setBusy(true);
    setError(undefined);
    try {
      const res = await fetch('/api/cart/coupon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? 'Could not apply this coupon.');
        return;
      }
      setValue('');
      startTransition(() => router.refresh());
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setError(undefined);
    try {
      await fetch('/api/cart/coupon', { method: 'DELETE' });
      startTransition(() => router.refresh());
    } finally {
      setBusy(false);
    }
  }

  if (appliedCode && !initialError) {
    return (
      <div className="flex items-center justify-between gap-3 border border-green-600/30 bg-green-50 px-3 py-2 text-sm">
        <span className="flex items-center gap-2 text-green-800">
          <Tag className="h-4 w-4" />
          <span>
            <span className="font-semibold">{appliedCode}</span> applied
            {appliedLabel ? ` — ${appliedLabel}` : ''}
          </span>
        </span>
        <button
          type="button"
          onClick={remove}
          disabled={busy}
          aria-label="Remove coupon"
          className="flex items-center gap-1 text-xs text-ink-600 hover:text-maroon-600 disabled:opacity-50"
        >
          <X className="h-4 w-4" /> Remove
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={apply} className="space-y-2">
      <label className="block text-xs font-medium uppercase tracking-wider text-ink-500">
        Coupon code
      </label>
      <div className="flex gap-2">
        <input
          name="code"
          value={value}
          onChange={(e) => setValue(e.target.value.toUpperCase())}
          placeholder="Enter code"
          autoComplete="off"
          className="h-10 min-w-0 flex-1 border border-ivory-400 bg-white px-3 text-sm uppercase focus:border-maroon-600 focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy || !value.trim()}
          className="h-10 bg-maroon-600 px-5 text-xs font-medium uppercase tracking-wide text-ivory-100 transition-colors hover:bg-maroon-700 disabled:opacity-50"
        >
          {busy ? '…' : 'Apply'}
        </button>
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </form>
  );
}
