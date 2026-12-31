import { redirect } from 'next/navigation';
import Script from 'next/script';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { getCart, computeTotals } from '@/lib/cart';
import { formatInr } from '@/lib/format';
import { buildMetadata } from '@/lib/seo';
import { isFlagEnabled } from '@/lib/flags';
import { maxRedeemablePoints, pointsToInr } from '@/lib/loyalty';
import { CheckoutForm } from '@/components/shop/checkout-form';
import type { Metadata } from 'next';

export const metadata: Metadata = buildMetadata({
  title: 'Secure Checkout',
  path: '/checkout',
  noIndex: true,
});

export default async function CheckoutPage() {
  const session = await getServerSession(authOptions);
  // Require a signed-in customer before checkout (the cart / buy-now flows open a
  // login popup; this guards a direct visit to /checkout).
  if (!session?.user?.id) redirect('/login?callbackUrl=/checkout');
  const cart = await getCart(session.user.id);
  if (cart.lines.length === 0) redirect('/cart');

  const totals = computeTotals(cart);
  const prefill = { email: session.user.email ?? '', name: session.user.name ?? '' };

  // Saved addresses the shopper can reuse. Dedupe rows that past orders created
  // for the same physical address so the picker stays tidy.
  const addressRows = await prisma.address.findMany({
    where: { userId: session.user.id },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    take: 30,
  });
  const seen = new Set<string>();
  const savedAddresses = addressRows
    .filter((a) => {
      const key = `${a.fullName}|${a.line1}|${a.line2 ?? ''}|${a.pincode}`.toLowerCase().replace(/\s+/g, '');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 6)
    .map((a) => ({
      id: a.id,
      fullName: a.fullName,
      phone: a.phone,
      email: a.email ?? '',
      line1: a.line1,
      line2: a.line2 ?? '',
      city: a.city,
      state: a.state,
      pincode: a.pincode,
    }));

  // Pyar points the signed-in shopper can spend on this order (flag-gated).
  let loyalty: { points: number; value: number } | undefined;
  if (session?.user?.id && (await isFlagEnabled('loyalty'))) {
    const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { loyaltyPoints: true } });
    const redeemable = maxRedeemablePoints(totals.subtotal, user?.loyaltyPoints ?? 0);
    if (redeemable > 0) loyalty = { points: redeemable, value: pointsToInr(redeemable) };
  }

  return (
    <>
      <Script
        src="https://sdk.cashfree.com/js/v3/cashfree.js"
        strategy="afterInteractive"
      />

      <div className="container py-10">
        <h1 className="font-display text-display-lg text-maroon-600">Checkout</h1>

        <div className="mt-8 grid gap-10 lg:grid-cols-[1.4fr,1fr]">
          <CheckoutForm
            prefill={prefill}
            savedAddresses={savedAddresses}
            cashfreeMode={process.env.NEXT_PUBLIC_CASHFREE_MODE ?? 'sandbox'}
            loyalty={loyalty}
          />

          <aside className="h-fit border border-ivory-300 bg-ivory-50 p-6 lg:sticky lg:top-32">
            <h2 className="font-serif text-xl text-ink-900">Your order</h2>
            <ul className="mt-6 divide-y divide-ivory-300">
              {cart.lines.map((l) => (
                <li key={l.id} className="flex justify-between py-3 text-sm">
                  <div>
                    <div className="font-medium text-ink-900">{l.variant.product.title}</div>
                    <div className="text-xs text-ink-500">
                      {l.variant.title} · Qty {l.quantity}
                    </div>
                  </div>
                  <div className="text-maroon-600">{formatInr(Number(l.unitPrice) * l.quantity)}</div>
                </li>
              ))}
            </ul>
            <dl className="mt-6 space-y-2 text-sm">
              <Row label="Subtotal" value={formatInr(totals.subtotal)} />
              {totals.discount > 0 && <Row label="Discount" value={`− ${formatInr(totals.discount)}`} />}
              <Row label="Shipping" value={totals.shipping === 0 ? 'Free' : formatInr(totals.shipping)} />
              <div className="border-t border-ivory-300 pt-3" />
              <Row label="Total" value={formatInr(totals.grandTotal)} bold />
            </dl>
          </aside>
        </div>
      </div>
    </>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between ${bold ? 'text-base font-semibold text-maroon-600' : 'text-ink-700'}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
