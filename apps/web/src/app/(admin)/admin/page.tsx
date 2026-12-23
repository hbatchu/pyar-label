import { prisma } from '@/lib/db';
import { formatInr, formatDate } from '@/lib/format';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

/** Resolve a query, but never let one failure 500 the whole dashboard. */
async function safe<T>(label: string, p: Promise<T>, fallback: T): Promise<T> {
  try {
    return await p;
  } catch (err) {
    console.error(`[admin/dashboard] "${label}" query failed:`, err);
    return fallback;
  }
}

export default async function AdminDashboard() {
  const since = new Date(Date.now() - 30 * 86400_000);

  const [revenue, ordersCount, pendingCount, lowStock, recentOrders, topProducts] = await Promise.all([
    safe(
      'revenue',
      prisma.order
        .aggregate({
          _sum: { grandTotal: true },
          where: { placedAt: { gte: since }, status: { in: ['CONFIRMED', 'SHIPPED', 'DELIVERED', 'PROCESSING'] } },
        })
        .then((r) => Number(r._sum.grandTotal ?? 0)),
      0,
    ),
    safe('ordersCount', prisma.order.count({ where: { placedAt: { gte: since } } }), 0),
    safe(
      'pendingCount',
      prisma.order.count({ where: { status: { in: ['CONFIRMED', 'PROCESSING', 'AWAITING_PICKUP'] } } }),
      0,
    ),
    safe(
      'lowStock',
      prisma.inventoryItem.findMany({
        where: { quantity: { lte: prisma.inventoryItem.fields.reorderPoint } },
        include: { variant: { include: { product: true } } },
        take: 10,
      }),
      [],
    ),
    safe(
      'recentOrders',
      prisma.order.findMany({
        take: 10,
        orderBy: { placedAt: 'desc' },
        include: { shippingAddress: true, lines: true },
      }),
      [],
    ),
    safe(
      'topProducts',
      prisma.orderLine.groupBy({
        by: ['variantId'],
        _sum: { quantity: true, lineTotal: true },
        orderBy: { _sum: { quantity: 'desc' } },
        take: 5,
      }),
      [],
    ),
  ]);

  const topVariantIds = topProducts.map((t) => t.variantId);
  const topVariants = await safe(
    'topVariants',
    prisma.productVariant.findMany({
      where: { id: { in: topVariantIds } },
      include: { product: true },
    }),
    [],
  );

  return (
    <div>
      <h1 className="font-display text-3xl text-maroon-600">Dashboard</h1>
      <p className="mt-1 text-sm text-ink-500">Last 30 days</p>

      <div className="mt-8 grid gap-4 md:grid-cols-4">
        <KpiCard label="Revenue"      value={formatInr(revenue)} />
        <KpiCard label="Orders"       value={String(ordersCount)} />
        <KpiCard label="Pending ship" value={String(pendingCount)} />
        <KpiCard label="Low stock"    value={String(lowStock.length)} />
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[2fr,1fr]">
        <section>
          <div className="mb-4 flex items-end justify-between">
            <h2 className="font-serif text-xl text-ink-900">Recent orders</h2>
            <Link href="/admin/orders" className="link-elegant text-sm text-maroon-600">View all →</Link>
          </div>
          <div className="overflow-x-auto border border-ivory-300 bg-ivory-50">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-ivory-200 text-left text-xs uppercase tracking-wider text-ink-700">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory-300">
                {recentOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-ivory-100">
                    <td className="px-4 py-3">
                      <Link href={`/admin/orders/${o.orderNumber}`} className="text-maroon-600 hover:underline">
                        {o.orderNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3">{o.shippingAddress?.fullName ?? '—'}</td>
                    <td className="px-4 py-3 text-xs">{o.status}</td>
                    <td className="px-4 py-3 text-right font-semibold">{formatInr(Number(o.grandTotal))}</td>
                    <td className="px-4 py-3 text-xs text-ink-500">{formatDate(o.placedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className="mb-4 font-serif text-xl text-ink-900">Top sellers</h2>
          <ul className="divide-y divide-ivory-300 border border-ivory-300 bg-ivory-50">
            {topProducts.map((t) => {
              const v = topVariants.find((vv) => vv.id === t.variantId);
              return (
                <li key={t.variantId} className="flex items-start justify-between p-4 text-sm">
                  <div>
                    <div className="font-medium text-ink-900">{v?.product.title ?? t.variantId}</div>
                    <div className="text-xs text-ink-500">{v?.title}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-maroon-600">{t._sum.quantity ?? 0} sold</div>
                    <div className="text-xs text-ink-500">{formatInr(Number(t._sum.lineTotal ?? 0))}</div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}

function KpiCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-ivory-300 bg-ivory-50 p-5">
      <div className="text-xs uppercase tracking-wider text-ink-700">{label}</div>
      <div className="mt-2 font-display text-3xl text-maroon-600">{value}</div>
    </div>
  );
}
