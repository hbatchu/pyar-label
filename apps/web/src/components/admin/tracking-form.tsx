'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';

type TrackingStatus = 'SHIPPED' | 'OUT_FOR_DELIVERY' | 'DELIVERED';

const STATUS_OPTIONS: { value: TrackingStatus; label: string }[] = [
  { value: 'SHIPPED', label: 'Shipped (in transit)' },
  { value: 'OUT_FOR_DELIVERY', label: 'Out for delivery' },
  { value: 'DELIVERED', label: 'Delivered' },
];

export function TrackingForm({
  orderNumber,
  initial,
}: {
  orderNumber: string;
  initial: {
    courierName: string | null;
    awbNumber: string | null;
    trackingUrl: string | null;
    status: TrackingStatus;
  };
}) {
  const router = useRouter();
  const [courierName, setCourierName] = useState(initial.courierName ?? '');
  const [awbNumber, setAwbNumber] = useState(initial.awbNumber ?? '');
  const [trackingUrl, setTrackingUrl] = useState(initial.trackingUrl ?? '');
  const [status, setStatus] = useState<TrackingStatus>(initial.status);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderNumber}/ship`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          courierName: courierName.trim(),
          awbNumber: awbNumber.trim(),
          trackingUrl: trackingUrl.trim(),
          status,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Failed to save');
      setMsg({ kind: 'ok', text: 'Tracking saved — now visible to the customer.' });
      router.refresh();
    } catch (err) {
      setMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Something went wrong' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="mt-4 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="courierName">Shipping partner</Label>
          <Input
            id="courierName"
            value={courierName}
            onChange={(e) => setCourierName(e.target.value)}
            placeholder="e.g. Delhivery, Blue Dart, India Post"
            required
          />
        </div>
        <div>
          <Label htmlFor="awbNumber">Tracking id</Label>
          <Input
            id="awbNumber"
            value={awbNumber}
            onChange={(e) => setAwbNumber(e.target.value)}
            placeholder="AWB / consignment number"
            required
          />
        </div>
      </div>

      <div>
        <Label htmlFor="trackingUrl">Tracking link (optional)</Label>
        <Input
          id="trackingUrl"
          type="url"
          value={trackingUrl}
          onChange={(e) => setTrackingUrl(e.target.value)}
          placeholder="https://courier.com/track/..."
        />
      </div>

      <div>
        <Label htmlFor="status">Status</Label>
        <select
          id="status"
          value={status}
          onChange={(e) => setStatus(e.target.value as TrackingStatus)}
          className="h-11 w-full border border-ivory-300 bg-white px-4 text-sm text-ink-900 focus:border-maroon-600 focus:outline-none focus:ring-1 focus:ring-maroon-600/20"
        >
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" size="sm" variant="primary" disabled={busy}>
          {busy ? 'Saving…' : 'Save tracking'}
        </Button>
        {msg && (
          <span className={`text-xs ${msg.kind === 'ok' ? 'text-green-700' : 'text-red-600'}`}>
            {msg.text}
          </span>
        )}
      </div>
    </form>
  );
}
