import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { formatInr, formatDate } from '@/lib/format';
import { buildMetadata } from '@/lib/seo';
import type { Metadata } from 'next';

export const metadata: Metadata = buildMetadata({ title: 'My Orders', path: '/account/orders', noIndex: true });

export default async function OrdersPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;

  const orders = await prisma.order.findMany({
    where: { userId: session.user.id },
    orderBy: { placedAt: 'desc' },
    include: { lines: true },
  });

  return (
    <div className="container py-12">
      <h1 className="font-display text-display-lg text-maroon-600">Your Orders</h1>

      {orders.length === 0 ? (
        <p className="mt-10 text-ink-700">No orders yet.</p>
      ) : (
        <ul className="mt-10 space-y-4">
          {orders.map((o) => (
            <li key={o.id} className="border border-ivory-300 bg-ivory-50 p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <Link href={`/account/orders/${o.orderNumber}`} className="font-serif text-lg text-ink-900 hover:text-maroon-600">
                    {o.orderNumber}
                  </Link>
                  <div className="mt-1 text-xs text-ink-500">
                    {o.lines.length} items · Placed {formatDate(o.placedAt)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-base font-semibold text-maroon-600">{formatInr(Number(o.grandTotal))}</div>
                  <StatusPill status={o.status} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const s = status.toLowerCase().replace(/_/g, ' ');
  const tone =
    status === 'DELIVERED'
      ? 'bg-sage-500 text-ivory-100'
      : status === 'CANCELLED' || status === 'FAILED' || status === 'REFUNDED'
      ? 'bg-red-600 text-ivory-100'
      : 'bg-gold-400 text-maroon-700';
  return (
    <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${tone}`}>
      {s}
    </span>
  );
}
