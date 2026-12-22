import Link from 'next/link';
import { prisma } from '@/lib/db';
import { formatInr, formatDate } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function AdminOrdersPage({ searchParams }: { searchParams: { q?: string; status?: string; page?: string } }) {
  const page = Math.max(1, Number(searchParams.page ?? 1));
  const take = 30;
  const where = {
    AND: [
      searchParams.status ? { status: searchParams.status as never } : {},
      searchParams.q
        ? {
            OR: [
              { orderNumber: { contains: searchParams.q, mode: 'insensitive' as const } },
              { guestEmail: { contains: searchParams.q, mode: 'insensitive' as const } },
            ],
          }
        : {},
    ],
  };
  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: { shippingAddress: true, lines: true, payments: true },
      orderBy: { placedAt: 'desc' },
      skip: (page - 1) * take,
      take,
    }),
    prisma.order.count({ where }),
  ]);

  return (
    <div>
      <div className="flex items-end justify-between">
        <h1 className="font-display text-3xl text-maroon-600">Orders</h1>
        <div className="text-sm text-ink-700">{total} orders</div>
      </div>

      <form className="mt-6 flex flex-wrap gap-2">
        <input
          name="q"
          defaultValue={searchParams.q ?? ''}
          placeholder="Search order number, email…"
          className="h-10 w-72 border border-ivory-300 bg-white px-3 text-sm focus:border-maroon-600 focus:outline-none"
        />
        <select name="status" defaultValue={searchParams.status ?? ''} className="h-10 border border-ivory-300 bg-white px-3 text-sm">
          <option value="">All statuses</option>
          {['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED', 'FAILED'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <button className="h-10 bg-maroon-600 px-4 text-xs font-semibold uppercase tracking-wider text-ivory-100">Filter</button>
      </form>

      <div className="mt-6 overflow-x-auto border border-ivory-300 bg-ivory-50">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-ivory-200 text-left text-xs uppercase tracking-wider text-ink-700">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ivory-300">
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-ivory-100">
                <td className="px-4 py-3">
                  <Link href={`/admin/orders/${o.orderNumber}`} className="text-maroon-600 hover:underline">
                    {o.orderNumber}
                  </Link>
                </td>
                <td className="px-4 py-3 text-xs text-ink-500">{formatDate(o.placedAt)}</td>
                <td className="px-4 py-3">
                  {o.shippingAddress?.fullName ?? o.guestEmail ?? '—'}
                </td>
                <td className="px-4 py-3 text-xs">{o.payments[0]?.method ?? '—'}</td>
                <td className="px-4 py-3 text-xs">{o.status}</td>
                <td className="px-4 py-3 text-right font-semibold">{formatInr(Number(o.grandTotal))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <nav className="mt-6 flex items-center justify-center gap-6 text-sm">
        {page > 1 && (
          <Link
            href={`?${new URLSearchParams({ ...searchParams, page: String(page - 1) })}`}
            className="link-elegant text-maroon-600"
          >
            ← Previous
          </Link>
        )}
        <span className="text-ink-700">Page {page} of {Math.max(1, Math.ceil(total / take))}</span>
        {page * take < total && (
          <Link
            href={`?${new URLSearchParams({ ...searchParams, page: String(page + 1) })}`}
            className="link-elegant text-maroon-600"
          >
            Next →
          </Link>
        )}
      </nav>
    </div>
  );
}
