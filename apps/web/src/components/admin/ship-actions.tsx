'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

export function ShipActions({ orderNumber, hasShipment }: { orderNumber: string; hasShipment: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState<null | 'awb' | 'label' | 'pickup'>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function act(action: 'awb' | 'label' | 'pickup') {
    setBusy(action);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderNumber}/ship`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? 'Failed');
      router.refresh();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex items-center gap-2">
      {!hasShipment && <Button size="sm" variant="primary" disabled={!!busy} onClick={() => act('awb')}>{busy === 'awb' ? 'Assigning…' : 'Assign AWB'}</Button>}
      {hasShipment && <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => act('label')}>{busy === 'label' ? 'Generating…' : 'Label'}</Button>}
      {hasShipment && <Button size="sm" variant="gold"      disabled={!!busy} onClick={() => act('pickup')}>{busy === 'pickup' ? 'Scheduling…' : 'Schedule pickup'}</Button>}
      {msg && <span className="text-xs text-red-600">{msg}</span>}
    </div>
  );
}
