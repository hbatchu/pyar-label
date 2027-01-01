'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';

export function CartLineActions({ lineId, quantity }: { lineId: string; quantity: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  async function patch(nextQty: number) {
    await fetch(`/api/cart/line/${lineId}`, {
      method: nextQty === 0 ? 'DELETE' : 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: nextQty === 0 ? undefined : JSON.stringify({ quantity: nextQty }),
    });
    window.dispatchEvent(new CustomEvent('cart:changed')); // header bag count
    start(() => router.refresh());
  }

  return (
    <div className="flex items-center justify-between">
      <div className="inline-flex items-center border border-ivory-300">
        <button className="h-8 w-8 hover:bg-ivory-200" onClick={() => patch(Math.max(1, quantity - 1))} disabled={pending}>−</button>
        <span className="w-8 text-center text-sm">{quantity}</span>
        <button className="h-8 w-8 hover:bg-ivory-200" onClick={() => patch(Math.min(10, quantity + 1))} disabled={pending}>+</button>
      </div>
      <button
        onClick={() => patch(0)}
        disabled={pending}
        className="flex items-center gap-1 text-xs text-ink-500 hover:text-maroon-600"
        aria-label="Remove item"
      >
        <Trash2 className="h-3.5 w-3.5" /> Remove
      </button>
    </div>
  );
}
