'use client';

import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatInr } from '@/lib/format';
import { AuthGateModal } from '@/components/shop/auth-gate';

interface Variant {
  id: string;
  title: string;
  color?: string | null;
  size?: string | null;
  price: number;
  available: number;
  inStock: boolean;
}

const LOW_STOCK_THRESHOLD = 5;

export function AddToCart({ variants }: { variants: Variant[] }) {
  const router = useRouter();
  const { status } = useSession();
  const [selected, setSelected] = useState<string | undefined>(
    variants.find((v) => v.inStock)?.id ?? variants[0]?.id,
  );
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const [gateOpen, setGateOpen] = useState(false);
  const addedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function celebrateAdd() {
    // Pulse the header bag icon and show the confirmation toast.
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('cart:added'));
    setAdded(true);
    if (addedTimer.current) clearTimeout(addedTimer.current);
    addedTimer.current = setTimeout(() => setAdded(false), 2600);
  }

  const chosen = useMemo(() => variants.find((v) => v.id === selected), [variants, selected]);
  const maxQty = Math.min(10, Math.max(1, chosen?.available ?? 1));
  const safeQty = Math.min(qty, maxQty);
  const sizes = useMemo(() => Array.from(new Set(variants.map((v) => v.size).filter(Boolean))), [variants]);
  const colors = useMemo(
    () => Array.from(new Map(variants.filter((v) => v.color).map((v) => [v.color, v])).values()),
    [variants],
  );

  async function addToCart({ buyNow }: { buyNow?: boolean }) {
    if (!chosen) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ variantId: chosen.id, quantity: safeQty }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? 'Could not add to bag');
      router.refresh();
      if (buyNow) {
        // Must be signed in to place an order — open the login popup if needed.
        if (status === 'authenticated') router.push('/checkout');
        else {
          celebrateAdd();
          setGateOpen(true);
        }
      } else {
        celebrateAdd();
      }
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
    <div className="space-y-5">
      {colors.length > 1 && (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-800">Colour</span>
            <span className="text-xs text-ink-500">{chosen?.color}</span>
          </div>
          <div className="flex gap-2">
            {colors.map((v) => (
              <button
                key={v.id}
                onClick={() => setSelected(v.id)}
                aria-label={v.color ?? ''}
                className={`h-10 w-10 rounded-full border-2 transition-all ${
                  chosen?.color === v.color ? 'border-maroon-600 scale-110' : 'border-ivory-300'
                }`}
                style={{ background: swatchBg(v.color ?? '') }}
              />
            ))}
          </div>
        </div>
      )}

      {sizes.length > 0 && (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-800">Size</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {sizes.map((s) => {
              const match = variants.find((v) => v.size === s && (!chosen?.color || v.color === chosen.color));
              const disabled = !match?.inStock;
              return (
                <button
                  key={s}
                  disabled={disabled}
                  onClick={() => match && setSelected(match.id)}
                  className={`flex h-12 min-w-[52px] flex-col items-center justify-center px-4 leading-tight transition-all ${
                    chosen?.id === match?.id
                      ? 'border-2 border-maroon-600 bg-maroon-600 text-ivory-100'
                      : 'border border-ivory-300 text-ink-800 hover:border-maroon-600'
                  } ${disabled ? 'line-through opacity-50 hover:border-ivory-300' : ''}`}
                >
                  <span className="text-sm">{s}</span>
                  <span className={`text-[10px] ${chosen?.id === match?.id ? 'text-ivory-200' : 'text-ink-500'}`}>
                    {!match || match.available === 0 ? 'sold out' : `${match.available} left`}
                  </span>
                </button>
              );
            })}
          </div>
          {chosen && chosen.available > 0 && (
            <p className={`mt-2 text-sm ${chosen.available <= LOW_STOCK_THRESHOLD ? 'font-medium text-maroon-600' : 'text-ink-600'}`}>
              {chosen.available <= LOW_STOCK_THRESHOLD
                ? `Hurry — only ${chosen.available} left in ${chosen.size ?? 'this size'}`
                : `${chosen.available} in stock`}
            </p>
          )}
        </div>
      )}

      <div>
        <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-ink-800">Quantity</span>
        <div className="inline-flex items-center border border-ivory-300">
          <button className="h-11 w-11 text-lg hover:bg-ivory-200" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
          <span className="w-12 text-center text-sm">{safeQty}</span>
          <button className="h-11 w-11 text-lg hover:bg-ivory-200 disabled:opacity-40" aria-label="Increase quantity" disabled={safeQty >= maxQty} onClick={() => setQty(() => Math.min(maxQty, safeQty + 1))}>+</button>
        </div>
      </div>

      <div className="flex flex-col gap-3 pt-2 sm:flex-row">
        <Button size="lg" variant="secondary" disabled={!chosen?.inStock || busy} onClick={() => addToCart({})} className="flex-1">
          {chosen?.inStock ? (busy ? 'Adding…' : `Add to bag — ${formatInr(chosen.price * safeQty)}`) : 'Sold Out'}
        </Button>
        <Button size="lg" variant="primary" disabled={!chosen?.inStock || busy} onClick={() => addToCart({ buyNow: true })} className="flex-1">
          Buy it now
        </Button>
      </div>

      {msg && <p role="status" className="text-sm text-maroon-600">{msg}</p>}
    </div>

    {/* Sticky Add to bag bar — mobile only (pr-20 keeps clear of the WhatsApp button) */}
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ivory-300 bg-ivory-50/95 pl-4 pr-20 pt-3 backdrop-blur [padding-bottom:max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
      <button
        type="button"
        onClick={() => addToCart({})}
        disabled={!chosen?.inStock || busy}
        className="flex h-12 w-full items-center justify-center bg-maroon-600 text-sm font-medium uppercase tracking-wide text-ivory-100 transition-colors hover:bg-maroon-700 disabled:opacity-50"
      >
        {chosen?.inStock ? (busy ? 'Adding…' : `Add to bag — ${formatInr((chosen?.price ?? 0) * safeQty)}`) : 'Sold out'}
      </button>
    </div>

    {/* Added-to-bag confirmation toast */}
    {added && (
      <div
        role="status"
        className="fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 md:bottom-10"
      >
        <div className="animate-cart-pop flex items-center gap-3 rounded-full bg-maroon-600 py-3 pl-3 pr-5 text-ivory-100 shadow-soft">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ivory-50 text-maroon-600">
            <Check className="h-4 w-4" strokeWidth={3} />
          </span>
          <span className="text-sm font-semibold">Added to your bag</span>
        </div>
      </div>
    )}

    <AuthGateModal open={gateOpen} onClose={() => setGateOpen(false)} callbackUrl="/checkout" />
    </>
  );
}

function swatchBg(name: string): string {
  const lower = name.toLowerCase();
  const map: Record<string, string> = {
    maroon: '#6B0F1A', red: '#B22234', gold: '#C9A449', green: '#4A5D3A',
    pink: '#E8B4B8', ivory: '#FBF4E6', navy: '#1B2A4E', black: '#1A1A1A',
  };
  for (const k of Object.keys(map)) if (lower.includes(k)) return map[k];
  return '#DCCBA3';
}
