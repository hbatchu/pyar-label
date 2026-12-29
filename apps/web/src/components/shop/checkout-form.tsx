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

export function CheckoutForm({
  prefill,
  cashfreeMode,
  loyalty,
}: {
  prefill: { email: string; name: string };
  cashfreeMode: string;
  loyalty?: { points: number; value: number };
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usePoints, setUsePoints] = useState(false);

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: prefill.email,
      fullName: prefill.name,
      phone: '',
      line1: '',
      line2: '',
      city: '',
      state: '',
      pincode: '',
    },
  });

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
