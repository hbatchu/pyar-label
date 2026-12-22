import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { formatInr, formatDateTime } from '@/lib/format';
import { ShipActions } from '@/components/admin/ship-actions';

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

          {/* Shipping */}
          <section className="border border-ivory-300 bg-ivory-50 p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg text-ink-900">Shipment</h2>
              <ShipActions orderNumber={order.orderNumber} hasShipment={!!ship?.awbNumber} />
            </div>
            {ship ? (
              <div className="mt-4 space-y-2 text-sm">
                <div>Courier: <strong>{ship.courierName ?? '—'}</strong></div>
                <div>AWB: <strong>{ship.awbNumber ?? 'Not yet assigned'}</strong></div>
                <div>Status: <strong>{ship.status}</strong></div>
                {ship.labelUrl && <a className="text-maroon-600 underline" href={ship.labelUrl} target="_blank" rel="noopener noreferrer">Download label</a>}
                {ship.invoiceUrl && <a className="ml-4 text-maroon-600 underline" href={ship.invoiceUrl} target="_blank" rel="noopener noreferrer">Download invoice</a>}
                {ship.events.length > 0 && (
                  <ol className="mt-4 space-y-1 border-t border-ivory-300 pt-4 text-xs">
                    {ship.events.map((e) => (
                      <li key={e.id} className="flex justify-between">
                        <span>{e.status}{e.location ? ` · ${e.location}` : ''}</span>
                        <span className="text-ink-500">{formatDateTime(e.occurredAt)}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            ) : (
              <p className="mt-4 text-sm text-ink-500">No shipment created yet.</p>
            )}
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
              <Row label="GST"           value={formatInr(Number(order.taxTotal))} />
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
