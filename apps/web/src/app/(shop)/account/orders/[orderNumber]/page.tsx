import Image from 'next/image';
import { notFound } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { formatInr, formatDateTime } from '@/lib/format';
import { buildMetadata } from '@/lib/seo';
import { UnboxingNotice } from '@/components/shop/unboxing-notice';
import type { Metadata } from 'next';

export const metadata: Metadata = buildMetadata({ title: 'Order', noIndex: true });

// Paid orders that are not yet dispatched — show a "being prepared" note.
const PROCESSING_STATUSES: Set<string> = new Set(['CONFIRMED', 'PROCESSING', 'AWAITING_PICKUP']);

export default async function OrderDetailPage({ params }: { params: { orderNumber: string } }) {
  const session = await getServerSession(authOptions);
  const order = await prisma.order.findUnique({
    where: { orderNumber: params.orderNumber },
    include: {
      lines: true,
      shippingAddress: true,
      payments: true,
      shipments: { include: { events: { orderBy: { occurredAt: 'desc' }, take: 10 } } },
    },
  });
  if (!order) notFound();
  if (order.userId && order.userId !== session?.user?.id) notFound();

  const shipment = order.shipments[0];

  return (
    <div className="container py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold-500">Order</p>
          <h1 className="mt-1 font-display text-3xl text-maroon-600">{order.orderNumber}</h1>
          <p className="mt-1 text-sm text-ink-500">Placed {formatDateTime(order.placedAt)}</p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-semibold text-maroon-600">{formatInr(Number(order.grandTotal))}</div>
          <div className="text-xs uppercase tracking-wider text-ink-700">{order.status}</div>
        </div>
      </div>

      <div className="mt-8">
        <UnboxingNotice />
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.4fr,1fr]">
        {/* Items */}
        <div>
          <h2 className="font-serif text-xl text-ink-900">Items</h2>
          <ul className="mt-4 divide-y divide-ivory-300 border-y border-ivory-300">
            {order.lines.map((l) => (
              <li key={l.id} className="flex gap-4 py-4">
                {l.imageUrl && (
                  <div className="relative h-24 w-20 flex-shrink-0 overflow-hidden bg-ivory-200">
                    <Image src={l.imageUrl} alt={l.productTitle} fill sizes="80px" className="object-cover" />
                  </div>
                )}
                <div className="flex-1">
                  <div className="font-medium text-ink-900">{l.productTitle}</div>
                  <div className="text-xs text-ink-500">{l.variantTitle} · Qty {l.quantity}</div>
                </div>
                <div className="text-sm font-semibold text-maroon-600">{formatInr(Number(l.lineTotal))}</div>
              </li>
            ))}
          </ul>

          {shipment?.awbNumber ? (
            <section className="mt-10">
              <h2 className="font-serif text-xl text-ink-900">Tracking</h2>
              <div className="mt-4 border border-ivory-300 bg-ivory-50 p-5 text-sm">
                <div>Shipping partner: <strong>{shipment.courierName ?? '—'}</strong></div>
                <div>Tracking id: <strong>{shipment.awbNumber}</strong></div>
                {shipment.shippedAt && (
                  <div className="mt-1 text-xs text-ink-500">Dispatched {formatDateTime(shipment.shippedAt)}</div>
                )}
                {shipment.trackingUrl && (
                  <a className="link-elegant mt-3 inline-block text-maroon-600" href={shipment.trackingUrl} target="_blank" rel="noopener noreferrer">
                    Track your shipment →
                  </a>
                )}
              </div>
            </section>
          ) : PROCESSING_STATUSES.has(order.status) ? (
            <section className="mt-10">
              <h2 className="font-serif text-xl text-ink-900">Tracking</h2>
              <div className="mt-4 border border-ivory-300 bg-ivory-50 p-5 text-sm text-ink-700">
                Your order is confirmed and being prepared. Tracking details will appear here once it is dispatched.
              </div>
            </section>
          ) : null}
        </div>

        {/* Summary + address */}
        <aside className="h-fit space-y-6">
          <div className="border border-ivory-300 bg-ivory-50 p-6 text-sm">
            <h3 className="font-serif text-base text-ink-900">Summary</h3>
            <dl className="mt-4 space-y-1">
              <Row label="Subtotal" value={formatInr(Number(order.subtotal))} />
              {Number(order.discountTotal) > 0 && <Row label="Discount" value={`− ${formatInr(Number(order.discountTotal))}`} />}
              <Row label="Shipping" value={Number(order.shippingTotal) === 0 ? 'Free' : formatInr(Number(order.shippingTotal))} />
              <div className="border-t border-ivory-300 pt-2" />
              <Row label="Total" value={formatInr(Number(order.grandTotal))} bold />
            </dl>
          </div>

          {order.shippingAddress && (
            <div className="border border-ivory-300 bg-ivory-50 p-6 text-sm">
              <h3 className="font-serif text-base text-ink-900">Shipping to</h3>
              <div className="mt-2 text-ink-700">
                {order.shippingAddress.fullName}<br />
                {order.shippingAddress.line1}<br />
                {order.shippingAddress.line2 ? <>{order.shippingAddress.line2}<br /></> : null}
                {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.pincode}<br />
                {order.shippingAddress.phone}
              </div>
            </div>
          )}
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
