import Link from 'next/link';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { fetchCashfreeOrder, mapCashfreeStatus } from '@/lib/cashfree';
import { Button } from '@/components/ui/button';
import { buildMetadata } from '@/lib/seo';
import { UnboxingNotice } from '@/components/shop/unboxing-notice';
import type { Metadata } from 'next';

export const metadata: Metadata = buildMetadata({
  title: 'Order status',
  path: '/checkout/callback',
  noIndex: true,
});

/**
 * Cashfree redirects users back here after payment.
 * We reconcile against Cashfree server-to-server in case the webhook is late,
 * then show the right confirmation or retry UI.
 */
export default async function CallbackPage({ searchParams }: { searchParams: { order_id?: string } }) {
  const orderNumber = searchParams.order_id;
  if (!orderNumber) redirect('/');

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { payments: true },
  });
  if (!order) redirect('/');

  // Display only: the webhook owns the status change because it also books stock, email and shipment.
  let paid = ['CONFIRMED', 'PROCESSING', 'AWAITING_PICKUP', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(order.status);
  if (!paid) {
    const live = await fetchCashfreeOrder(orderNumber).catch(() => null);
    paid = !!live?.payments?.some((p) => mapCashfreeStatus(p.payment_status) === 'SUCCESS');
  }

  return (
    <div className="container py-24 text-center">
      {paid ? (
        <>
          <h1 className="font-display text-display-lg text-maroon-600">Thank you ✓</h1>
          <p className="mt-3 text-ink-700">
            Your order <strong>{orderNumber}</strong> is confirmed. We just sent the details to your inbox.
          </p>
          <div className="mx-auto mt-8 max-w-xl text-left">
            <UnboxingNotice />
          </div>
          <div className="mt-8 flex justify-center gap-3">
            <Link href={`/account/orders/${orderNumber}`}><Button variant="primary">View order</Button></Link>
            <Link href="/collections/new-arrivals"><Button variant="secondary">Keep shopping</Button></Link>
          </div>
        </>
      ) : (
        <>
          <h1 className="font-display text-display-lg text-maroon-600">Payment not completed</h1>
          <p className="mt-3 text-ink-700">
            Your order <strong>{orderNumber}</strong> wasn't paid. You can retry or try a different method.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Link href="/checkout"><Button variant="primary">Retry payment</Button></Link>
            <Link href="/cart"><Button variant="secondary">Back to bag</Button></Link>
          </div>
        </>
      )}
    </div>
  );
}
