import { prisma } from '@/lib/db';
import { formatDate, formatInr } from '@/lib/format';

export const dynamic = 'force-dynamic';

/**
 * Best display name for a customer. Many customers sign in by phone OTP and
 * never set a profile name, so User.name is null for them — they used to show
 * as "—". Fall back to the profile first/last name, then the name on their most
 * recent order's shipping address, then the email/phone, so every real customer
 * is identifiable.
 */
function displayName(u: {
  name: string | null;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  orders: { shippingAddress: { fullName: string } | null }[];
}): string {
  if (u.name?.trim()) return u.name.trim();
  const full = [u.firstName, u.lastName].filter(Boolean).join(' ').trim();
  if (full) return full;
  const fromOrder = u.orders.find((o) => o.shippingAddress?.fullName?.trim())?.shippingAddress?.fullName?.trim();
  if (fromOrder) return fromOrder;
  if (u.email) return u.email.split('@')[0];
  if (u.phone) return u.phone;
  return '—';
}

export default async function AdminCustomersPage() {
  const users = await prisma.user.findMany({
    where: { role: 'CUSTOMER' },
    include: {
      orders: {
        select: { grandTotal: true, placedAt: true, shippingAddress: { select: { fullName: true } } },
        orderBy: { placedAt: 'desc' },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  return (
    <div>
      <h1 className="font-display text-3xl text-maroon-600">Customers</h1>
      <div className="mt-6 overflow-x-auto border border-ivory-300 bg-ivory-50">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-ivory-200 text-left text-xs uppercase tracking-wider text-ink-700">
            <tr>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Contact</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3 text-right">Orders</th>
              <th className="px-4 py-3 text-right">LTV</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ivory-300">
            {users.map((u) => {
              const ltv = u.orders.reduce((s, o) => s + Number(o.grandTotal), 0);
              return (
                <tr key={u.id} className="hover:bg-ivory-100">
                  <td className="px-4 py-3">{displayName(u)}</td>
                  <td className="px-4 py-3 text-xs">
                    <div>{u.email ?? '—'}</div>
                    {u.phone && <div className="text-ink-500">{u.phone}</div>}
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-500">{formatDate(u.createdAt)}</td>
                  <td className="px-4 py-3 text-right">{u.orders.length}</td>
                  <td className="px-4 py-3 text-right font-semibold">{formatInr(ltv)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
