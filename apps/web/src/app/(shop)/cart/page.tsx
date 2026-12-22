import Link from 'next/link';
import Image from 'next/image';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getCart, computeTotals } from '@/lib/cart';
import { evaluateCoupon } from '@/lib/coupon';
import { formatInr } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { buildMetadata } from '@/lib/seo';
import { CartLineActions } from '@/components/shop/cart-line-actions';
import { CouponForm } from '@/components/shop/coupon-form';
import type { Metadata } from 'next';

export const metadata: Metadata = buildMetadata({ title: 'Your Bag', path: '/cart', noIndex: true });

export default async function CartPage() {
  const session = await getServerSession(authOptions);
  const cart = await getCart(session?.user?.id);
  const coupon = cart.couponCode ? await evaluateCoupon(cart.couponCode, cart) : undefined;
  const totals = computeTotals(cart, { couponDiscount: coupon?.applied?.discount ?? 0 });
  const freeShipping = coupon?.applied?.freeShipping ?? false;

  if (cart.lines.length === 0) {
    return (
      <div className="container py-24 text-center">
        <h1 className="font-display text-display-lg text-maroon-600">Your bag is empty</h1>
        <p className="mt-3 text-ink-700">Find a kurta set or dress you love and it will show up here.</p>
        <Link href="/collections/new-arrivals" className="mt-8 inline-block">
          <Button variant="primary">Shop New Arrivals</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="container py-12">
      <h1 className="font-display text-display-lg text-maroon-600">Your Bag</h1>
      <p className="mt-1 text-sm text-ink-500">
        {totals.itemCount} {totals.itemCount === 1 ? 'piece' : 'pieces'}
      </p>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr,380px]">
        {/* Lines */}
        <ul className="divide-y divide-ivory-300">
          {cart.lines.map((l) => {
            const img = l.variant.product.media[0]?.url;
            return (
              <li key={l.id} className="flex gap-4 py-6">
                {img && (
                  <div className="relative h-32 w-24 flex-shrink-0 overflow-hidden bg-ivory-200">
                    <Image src={img} alt={l.variant.product.title} fill sizes="96px" className="object-cover" />
                  </div>
                )}
                <div className="flex flex-1 flex-col">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <Link
                        href={`/product/${l.variant.product.slug}`}
                        className="font-serif text-base text-ink-900 hover:text-maroon-600"
                      >
                        {l.variant.product.title}
                      </Link>
                      <p className="mt-1 text-xs text-ink-500">{l.variant.title}</p>
                    </div>
                    <div className="text-sm font-semibold text-maroon-600">
                      {formatInr(Number(l.unitPrice) * l.quantity)}
                    </div>
                  </div>
                  <div className="mt-auto pt-3">
                    <CartLineActions lineId={l.id} quantity={l.quantity} />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        {/* Summary */}
        <aside className="h-fit border border-ivory-300 bg-ivory-50 p-6 lg:sticky lg:top-32">
          <h2 className="font-serif text-xl text-ink-900">Order summary</h2>

          <div className="mt-6">
            <CouponForm
              appliedCode={coupon?.applied?.code ?? (coupon?.error ? cart.couponCode : null)}
              appliedLabel={coupon?.applied?.title ?? null}
              initialError={coupon?.error}
            />
          </div>

          <dl className="mt-6 space-y-3 text-sm">
            <Row label="Subtotal"               value={formatInr(totals.subtotal)} />
            {totals.discount > 0 && (
              <Row label={`Discount${cart.couponCode ? ` (${cart.couponCode})` : ''}`} value={`− ${formatInr(totals.discount)}`} />
            )}
            <Row label="Shipping"               value={totals.shipping === 0 ? 'Free' : formatInr(totals.shipping)} />
            {freeShipping && <Row label="Free shipping" value="Applied" />}
            <Row label="Includes GST"            value={formatInr(totals.tax)} />
            <div className="pt-3 border-t border-ivory-300" />
            <Row label="Grand total" value={formatInr(totals.grandTotal)} bold />
          </dl>

          <Link href="/checkout" className="mt-6 block">
            <Button size="lg" variant="primary" className="w-full">Proceed to checkout</Button>
          </Link>

          <p className="mt-4 text-center text-[11px] text-ink-500">
            UPI · Cards · Netbanking · Wallets · COD
          </p>
        </aside>
      </div>
    </div>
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
