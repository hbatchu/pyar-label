'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input, Label } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { formatInr } from '@/lib/format';

declare global {
  interface Window {
    Cashfree?: (config: { mode: string }) => {
      checkout: (opts: { paymentSessionId: string; redirectTarget?: string }) => Promise<unknown>;
    };
  }
}

const schema = z.object({
  email: z.string().email('Enter a valid email'),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number'),
  fullName: z.string().min(2, 'Full name is required'),
  line1: z.string().min(3, 'Address is required'),
  line2: z.string().optional(),
  city: z.string().min(2, 'City is required'),
  state: z.string().min(2, 'State is required'),
  pincode: z.string().regex(/^\d{6}$/, 'Enter a 6-digit PIN code'),
});
type FormData = z.infer<typeof schema>;

export interface SavedAddress {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
}

export function CheckoutForm({
  prefill,
  savedAddresses = [],
  cashfreeMode,
  loyalty,
}: {
  prefill: { email: string; name: string };
  savedAddresses?: SavedAddress[];
  cashfreeMode: string;
  loyalty?: { points: number; value: number };
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usePoints, setUsePoints] = useState(false);
  // Address book: pick a saved address, or enter a new one (and optionally save it).
  const [selectedId, setSelectedId] = useState<string | null>(savedAddresses[0]?.id ?? null);
  const [saveAddress, setSaveAddress] = useState(savedAddresses.length === 0);

  const first = savedAddresses[0];
  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: first
      ? { email: first.email || prefill.email, phone: first.phone, fullName: first.fullName, line1: first.line1, line2: first.line2, city: first.city, state: first.state, pincode: first.pincode }
      : { email: prefill.email, fullName: prefill.name, phone: '', line1: '', line2: '', city: '', state: '', pincode: '' },
  });

  function chooseSaved(a: SavedAddress) {
    setSelectedId(a.id);
    setSaveAddress(false);
    form.reset({
      email: a.email || prefill.email,
      phone: a.phone,
      fullName: a.fullName,
      line1: a.line1,
      line2: a.line2,
      city: a.city,
      state: a.state,
      pincode: a.pincode,
    });
  }

  function chooseNew() {
    setSelectedId(null);
    setSaveAddress(true);
    form.reset({ email: prefill.email, phone: '', fullName: prefill.name, line1: '', line2: '', city: '', state: '', pincode: '' });
  }

  async function onSubmit(data: FormData) {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ...data,
          paymentMethod: 'PREPAID',
          redeemPoints: usePoints && loyalty ? loyalty.points : 0,
          addressId: selectedId ?? undefined,
          saveAddress: selectedId ? false : saveAddress,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Could not start checkout');

      if (typeof window.Cashfree !== 'function') {
        throw new Error('Payment SDK did not load. Please refresh and try again.');
      }
      const cashfree = window.Cashfree({ mode: cashfreeMode });
      await cashfree.checkout({
        paymentSessionId: json.paymentSessionId,
        redirectTarget: '_self',
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
      setSubmitting(false);
    }
  }

  const err = form.formState.errors;

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
      <section>
        <h2 className="font-serif text-xl text-ink-900">Contact</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Email" error={err.email?.message}>
            <Input type="email" {...form.register('email')} />
          </Field>
          <Field label="Mobile" error={err.phone?.message}>
            <Input type="tel" maxLength={10} {...form.register('phone')} />
          </Field>
        </div>
      </section>

      <section>
        <h2 className="font-serif text-xl text-ink-900">Delivery address</h2>

        {savedAddresses.length > 0 && (
          <div className="mt-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">Saved addresses</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {savedAddresses.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => chooseSaved(a)}
                  className={`rounded-md border p-3 text-left text-sm transition-colors ${
                    selectedId === a.id ? 'border-maroon-600 bg-maroon-600/[0.05]' : 'border-ivory-300 hover:border-maroon-400'
                  }`}
                >
                  <div className="font-medium text-ink-900">{a.fullName}</div>
                  <div className="mt-0.5 text-xs text-ink-600">
                    {a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} {a.pincode}
                  </div>
                  <div className="text-xs text-ink-500">{a.phone}</div>
                </button>
              ))}
              <button
                type="button"
                onClick={chooseNew}
                className={`rounded-md border border-dashed p-3 text-left text-sm transition-colors ${
                  selectedId === null ? 'border-maroon-600 bg-maroon-600/[0.05] text-maroon-600' : 'border-ivory-400 text-ink-700 hover:border-maroon-400'
                }`}
              >
                + Use a new address
              </button>
            </div>
          </div>
        )}

        <div className="mt-4 grid gap-4">
          <Field label="Full name" error={err.fullName?.message}>
            <Input {...form.register('fullName')} />
          </Field>
          <Field label="Address line 1" error={err.line1?.message}>
            <Input {...form.register('line1')} placeholder="Flat, house no., building, street" />
          </Field>
          <Field label="Address line 2 (optional)" error={err.line2?.message}>
            <Input {...form.register('line2')} placeholder="Area, landmark" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="PIN code" error={err.pincode?.message}>
              <Input maxLength={6} {...form.register('pincode')} />
            </Field>
            <Field label="City" error={err.city?.message}>
              <Input {...form.register('city')} />
            </Field>
            <Field label="State" error={err.state?.message}>
              <Input {...form.register('state')} />
            </Field>
          </div>
        </div>

        {selectedId === null && (
          <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm text-ink-800">
            <input
              type="checkbox"
              checked={saveAddress}
              onChange={(e) => setSaveAddress(e.target.checked)}
              className="h-4 w-4 accent-maroon-600"
            />
            Save this address to my account for next time
          </label>
        )}
      </section>

      {loyalty && loyalty.points > 0 && (
        <section>
          <h2 className="font-serif text-xl text-ink-900">Pyar points</h2>
          <label className="mt-4 flex cursor-pointer items-start gap-3 border border-ivory-300 bg-white p-4">
            <input
              type="checkbox"
              checked={usePoints}
              onChange={(e) => setUsePoints(e.target.checked)}
              className="mt-1 h-4 w-4 accent-maroon-600"
            />
            <span className="text-sm">
              <span className="font-semibold text-ink-900">
                Use {loyalty.points} points to save {formatInr(loyalty.value)}
              </span>
              <span className="mt-0.5 block text-xs text-ink-500">
                Applied to this order’s total. 1 point = ₹1.
              </span>
            </span>
          </label>
        </section>
      )}

      <section>
        <h2 className="font-serif text-xl text-ink-900">Payment</h2>
        <div className="mt-4 border border-ivory-300 bg-white p-4">
          <div className="font-semibold text-ink-900">UPI · Cards · Netbanking · Wallets</div>
          <div className="mt-1 text-xs text-ink-500">Secure payment via Cashfree. You will complete payment on the next step.</div>
        </div>
      </section>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <Button size="lg" variant="primary" disabled={submitting} className="w-full">
        {submitting ? 'Processing…' : 'Place order'}
      </Button>

      <p className="text-center text-[11px] text-ink-500">
        Your payment is processed securely by Cashfree. PYAR never stores your card details.
      </p>
    </form>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <Label>{label}</Label>
      {children}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
