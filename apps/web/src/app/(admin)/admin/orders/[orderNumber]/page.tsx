import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { formatInr, formatDateTime } from '@/lib/format';
import { TrackingForm } from '@/components/admin/tracking-form';

export const dynamic = 'force-dynamic';

export default async function AdminOrderDetailPage({ params }: { params: { orderNumber: string } }) {
  const order = await prisma.order.findUnique({
    where: { orderNumber: params.orderNumber },
    include: {
      lines: true,
      shippingAddress: true,
      billingAddress: true,
      payments: true,
      refunds: true,
      events: { orderBy: { createdAt: 'desc' }, take: 20 },
      shipments: { include: { events: { orderBy: { occurredAt: 'desc' } } } },
    },
  });
  if (!order) notFound();
  const ship = order.shipments[0];
  const trackingStatus =
    ship?.status === 'DELIVERED'
      ? 'DELIVERED'
      : ship?.status === 'OUT_FOR_DELIVERY'
        ? 'OUT_FOR_DELIVERY'
        : 'SHIPPED';

  return (
    <div>
      <Link href="/admin/orders" className="link-elegant text-sm text-maroon-600">← All orders</Link>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-maroon-600">{order.orderNumber}</h1>
          <p className="mt-1 text-sm text-ink-500">Placed {formatDateTime(order.placedAt)}</p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-semibold text-maroon-600">{formatInr(Number(order.grandTotal))}</div>
          <div className="text-xs uppercase tracking-wider text-ink-700">{order.status}</div>
        </div>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1.6fr,1fr]">
        <div className="space-y-8">
          {/* Items */}
          <section className="border border-ivory-300 bg-ivory-50 p-6">
            <h2 className="font-serif text-lg text-ink-900">Items</h2>
            <table className="mt-4 w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wider text-ink-700">
                <tr><th className="py-2">Item</th><th className="py-2">SKU</th><th className="py-2 text-right">Qty</th><th className="py-2 text-right">Unit</th><th className="py-2 text-right">Total</th></tr>
              </thead>
              <tbody className="divide-y divide-ivory-300">
                {order.lines.map((l) => (
                  <tr key={l.id}>
                    <td className="py-3"><div>{l.productTitle}</div><div className="text-xs text-ink-500">{l.variantTitle}</div></td>
                    <td className="py-3 text-xs text-ink-700">{l.sku}</td>
                    <td className="py-3 text-right">{l.quantity}</td>
                    <td className="py-3 text-right">{formatInr(Number(l.unitPrice))}</td>
                    <td className="py-3 text-right font-semibold">{formatInr(Number(l.lineTotal))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Tracking — manual entry */}
          <section className="border border-ivory-300 bg-ivory-50 p-6">
            <h2 className="font-serif text-lg text-ink-900">Tracking</h2>
            {ship?.awbNumber ? (
              <div className="mt-4 space-y-1 border-b border-ivory-300 pb-4 text-sm">
                <div>Shipping partner: <strong>{ship.courierName ?? '—'}</strong></div>
                <div>Tracking id: <strong>{ship.awbNumber}</strong></div>
                <div>Status: <strong>{ship.status}</strong></div>
                {ship.trackingUrl && (
                  <a className="text-maroon-600 underline" href={ship.trackingUrl} target="_blank" rel="noopener noreferrer">
                    Open tracking link
                  </a>
                )}
                {ship.shippedAt && <div className="text-xs text-ink-500">Dispatched {formatDateTime(ship.shippedAt)}</div>}
              </div>
            ) : (
              <p className="mt-4 text-sm text-ink-500">
                No tracking yet. Add the tracking id and shipping partner below — it will show on the customer&apos;s order page.
              </p>
            )}
            <TrackingForm
              orderNumber={order.orderNumber}
              initial={{
                courierName: ship?.courierName ?? null,
                awbNumber: ship?.awbNumber ?? null,
                trackingUrl: ship?.trackingUrl ?? null,
                status: trackingStatus,
              }}
            />
          </section>

          {/* Timeline */}
          <section className="border border-ivory-300 bg-ivory-50 p-6">
            <h2 className="font-serif text-lg text-ink-900">Timeline</h2>
            <ol className="mt-4 space-y-2 text-xs">
              {order.events.map((e) => (
                <li key={e.id} className="flex justify-between">
                  <span>{e.type}</span>
                  <span className="text-ink-500">{formatDateTime(e.createdAt)}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="space-y-6">
          <div className="border border-ivory-300 bg-ivory-50 p-6 text-sm">
            <h3 className="font-serif text-base text-ink-900">Totals</h3>
            <dl className="mt-3 space-y-1">
              <Row label="Subtotal"      value={formatInr(Number(order.subtotal))} />
              <Row label="Discount"      value={formatInr(Number(order.discountTotal))} />
              <Row label="Shipping"      value={formatInr(Number(order.shippingTotal))} />
              <div className="border-t border-ivory-300 pt-1" />
              <Row label="Grand total"   value={formatInr(Number(order.grandTotal))} bold />
            </dl>
          </div>
          {order.shippingAddress && (
            <div className="border border-ivory-300 bg-ivory-50 p-6 text-sm">
              <h3 className="font-serif text-base text-ink-900">Shipping address</h3>
              <div className="mt-2 text-ink-700">
                {order.shippingAddress.fullName}<br />
                {order.shippingAddress.line1}<br />
                {order.shippingAddress.line2 ? <>{order.shippingAddress.line2}<br /></> : null}
                {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.pincode}<br />
                {order.shippingAddress.phone}
              </div>
            </div>
          )}
          <div className="border border-ivory-300 bg-ivory-50 p-6 text-sm">
            <h3 className="font-serif text-base text-ink-900">Payments</h3>
            <ul className="mt-2 space-y-2">
              {order.payments.map((p) => (
                <li key={p.id} className="flex items-center justify-between">
                  <div>
                    <div className="text-xs text-ink-700">{p.provider.toUpperCase()}{p.method ? ` · ${p.method}` : ''}</div>
                    <div className="text-[11px] text-ink-500">{p.providerPaymentId ?? '—'}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs">{p.status}</div>
                    <div className="text-sm font-semibold">{formatInr(Number(p.amount))}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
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
