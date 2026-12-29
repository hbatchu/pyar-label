import Link from 'next/link';
import { SignOutButton } from '@/components/layout/sign-out-button';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { formatInr, formatDate } from '@/lib/format';
import { buildMetadata } from '@/lib/seo';
import { isFlagEnabled } from '@/lib/flags';
import type { Metadata } from 'next';

export const metadata: Metadata = buildMetadata({ title: 'My Account', path: '/account', noIndex: true });

export default async function AccountPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;

  const [user, recent, loyaltyOn] = await Promise.all([
    prisma.user.findUnique({ where: { id: session.user.id } }),
    prisma.order.findMany({
      where: { userId: session.user.id },
      orderBy: { placedAt: 'desc' },
      take: 3,
    }),
    isFlagEnabled('loyalty'),
  ]);

  const loyaltyTxns = loyaltyOn
    ? await prisma.loyaltyTransaction.findMany({
        where: { userId: session.user.id },
        orderBy: { createdAt: 'desc' },
        take: 5,
      })
    : [];

  return (
    <div className="container py-12">
      <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="mt-1 font-display text-display-lg text-maroon-600">
            {user?.name ? `Welcome back, ${user.name}` : 'Welcome back'}
          </h1>
        </div>
          <SignOutButton className="px-4 py-2 text-base text-ink-900 hover:bg-ivory-200" />
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-2">
        <AccountTile href="/account/orders" title="Orders" body="Track your deliveries" />
        <AccountTile href="/account/wishlist" title="Wishlist" body="Pieces you adore" />
      </div>

      {loyaltyOn && (
        <section className="mt-14">
          <div className="border border-gold-300 bg-gradient-to-br from-ivory-50 to-ivory-200 p-6">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="font-serif text-xl text-ink-900">Pyar points</h2>
                <p className="mt-1 text-sm text-ink-700">Earn 2 points per ₹100. Redeem at checkout — 1 point = ₹1.</p>
              </div>
              <div className="text-right">
                <div className="font-display text-4xl text-maroon-600">{user?.loyaltyPoints ?? 0}</div>
                <div className="text-xs uppercase tracking-wider text-ink-500">points available</div>
              </div>
            </div>
            {loyaltyTxns.length > 0 && (
              <ul className="mt-5 divide-y divide-ivory-300 border-t border-ivory-300 pt-2 text-sm">
                {loyaltyTxns.map((t) => (
                  <li key={t.id} className="flex items-center justify-between py-2">
                    <span className="text-ink-700">
                      {t.delta > 0 ? 'Earned' : 'Redeemed'}
                      {t.note ? ` · ${t.note}` : ''}
                      <span className="ml-2 text-xs text-ink-500">{formatDate(t.createdAt)}</span>
                    </span>
                    <span className={t.delta > 0 ? 'font-semibold text-sage-600' : 'font-semibold text-maroon-600'}>
                      {t.delta > 0 ? `+${t.delta}` : t.delta}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      <section className="mt-14">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="font-serif text-xl text-ink-900">Recent orders</h2>
          <Link href="/account/orders" className="link-elegant text-sm text-maroon-600">View all →</Link>
        </div>
        {recent.length === 0 ? (
          <div className="border border-ivory-300 bg-ivory-50 py-12 text-center text-sm text-ink-500">
            Nothing here yet.
          </div>
        ) : (
          <ul className="divide-y divide-ivory-300 border border-ivory-300 bg-ivory-50">
            {recent.map((o) => (
              <li key={o.id} className="flex items-center justify-between p-4">
                <div>
                  <Link href={`/account/orders/${o.orderNumber}`} className="font-medium text-ink-900 hover:text-maroon-600">
                    {o.orderNumber}
                  </Link>
                  <div className="text-xs text-ink-500">Placed on {formatDate(o.placedAt)}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold text-maroon-600">{formatInr(Number(o.grandTotal))}</div>
                  <div className="text-xs text-ink-500">{o.status.toLowerCase()}</div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function AccountTile({ href, title, body }: { href: string; title: string; body: string }) {
  return (
    <Link
      href={href}
      className="block border border-ivory-300 bg-ivory-50 p-6 transition-all hover:border-maroon-600 hover:shadow-soft"
    >
      <div className="font-serif text-lg text-ink-900 group-hover:text-maroon-600">{title}</div>
      <div className="mt-1 text-sm text-ink-700">{body}</div>
    </Link>
  );
}
