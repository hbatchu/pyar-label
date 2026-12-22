import Link from 'next/link';
import { prisma } from '@/lib/db';

export const DEFAULT_PROMO = 'Free shipping across India on every order';

/** Static default bar — also the streaming fallback while the DB is queried. */
export function PromoBarFallback() {
  return <p className="bg-maroon-600 px-4 py-2 text-center text-sm text-ivory-100">{DEFAULT_PROMO}</p>;
}

/**
 * Top-of-store announcement bar. Shows the admin-configured sale banner when
 * one is active and in its date window, else the default free-shipping line.
 */
export async function PromoBanner() {
  const now = new Date();
  const banner = await prisma.banner.findFirst({
    where: {
      placement: 'promo_bar',
      active: true,
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
      ],
    },
    orderBy: [{ sortOrder: 'desc' }, { id: 'desc' }],
  });

  if (!banner) {
    return <PromoBarFallback />;
  }

  const content = (
    <span className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
      <span className="font-medium">{banner.title}</span>
      {banner.subtitle && <span className="opacity-80">· {banner.subtitle}</span>}
      {banner.cta && banner.linkUrl && (
        <span className="underline underline-offset-2">{banner.cta} →</span>
      )}
    </span>
  );

  const cls =
    'block bg-gold-gradient px-4 py-2 text-center text-sm font-medium text-maroon-700';

  return banner.linkUrl ? (
    <Link href={banner.linkUrl} className={`${cls} transition-[filter] hover:brightness-105`}>
      {content}
    </Link>
  ) : (
    <p className={cls}>{content}</p>
  );
}
