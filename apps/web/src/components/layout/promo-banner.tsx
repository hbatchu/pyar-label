import Link from 'next/link';
import { prisma } from '@/lib/db';
import { ShinyText } from '@/components/motion/shiny-text';

export const DEFAULT_PROMO = 'Free shipping across India on every order';

const FALLBACK_CLS =
  'bg-maroon-600 px-4 py-2.5 text-center text-sm font-semibold uppercase tracking-[0.12em] text-ivory-100 sm:text-base md:text-lg';

/** Static default bar — also the streaming fallback while the DB is queried. */
export function PromoBarFallback() {
  return (
    <p className={FALLBACK_CLS}>
      <span aria-hidden>✨ </span>
      <ShinyText>{DEFAULT_PROMO}</ShinyText>
      <span aria-hidden> ✨</span>
    </p>
  );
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
      <ShinyText className="font-semibold">{banner.title}</ShinyText>
      {banner.subtitle && <span className="opacity-80">· {banner.subtitle}</span>}
      {banner.cta && banner.linkUrl && (
        <span className="underline underline-offset-2">{banner.cta} →</span>
      )}
    </span>
  );

  const cls =
    'block bg-gold-gradient px-4 py-2.5 text-center text-sm font-semibold tracking-wide text-maroon-700 sm:text-base md:text-lg';

  return banner.linkUrl ? (
    <Link href={banner.linkUrl} className={`${cls} transition-[filter] hover:brightness-105`}>
      {content}
    </Link>
  ) : (
    <p className={cls}>{content}</p>
  );
}
