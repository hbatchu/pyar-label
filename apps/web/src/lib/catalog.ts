import { cache } from 'react';
import type { OrderStatus, Prisma } from '@prisma/client';
import { prisma } from './db';

export const SOLD_STATUSES: OrderStatus[] = [
  'CONFIRMED', 'PROCESSING', 'AWAITING_PICKUP', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED',
];

/** Sample reviews and sales are for local design preview only; production ignores the flag. */
export const SHOW_SAMPLES = process.env.SHOW_SAMPLE_DATA === 'true' && process.env.NODE_ENV !== 'production';

export const visibleReviews: Prisma.ReviewWhereInput = {
  approved: true,
  ...(SHOW_SAMPLES ? {} : { isSample: false }),
};

const TRENDING_MIN_VIEWS = 500;
const BEST_SELLER_MIN_UNITS = 5;
const BEST_SELLER_COUNT = 4;

export interface ProductStats {
  sold: number;
  rating: number | null;
  reviewCount: number;
  trending: boolean;
  bestSeller: boolean;
}

/** One query set per request, shared by every card and page through React cache(). */
export const getStats = cache(async (): Promise<Map<string, ProductStats>> => {
  const [products, lines, reviews] = await Promise.all([
    prisma.product.findMany({
      where: { status: 'ACTIVE' },
      select: { id: true, offlineUnitsSold: true, youtubeViews: true, variants: { select: { id: true } } },
    }),
    prisma.orderLine.groupBy({
      by: ['variantId'],
      where: { order: { status: { in: SOLD_STATUSES } } },
      _sum: { quantity: true },
    }),
    prisma.review.groupBy({ by: ['productId'], where: visibleReviews, _avg: { rating: true }, _count: true }),
  ]);

  const soldByVariant = new Map(lines.map((l) => [l.variantId, l._sum.quantity ?? 0]));
  const reviewByProduct = new Map(reviews.map((r) => [r.productId, r]));

  const rows = products.map((p) => {
    const sample = SHOW_SAMPLES ? Math.round(p.youtubeViews / 12) : 0;
    const sold =
      p.offlineUnitsSold + sample + p.variants.reduce((s, v) => s + (soldByVariant.get(v.id) ?? 0), 0);
    return { ...p, sold };
  });
  const best = new Set(
    rows
      .filter((r) => r.sold >= BEST_SELLER_MIN_UNITS)
      .sort((a, b) => b.sold - a.sold)
      .slice(0, BEST_SELLER_COUNT)
      .map((r) => r.id),
  );

  return new Map(
    rows.map((r) => {
      const review = reviewByProduct.get(r.id);
      return [
        r.id,
        {
          sold: r.sold,
          rating: review?._avg.rating ?? null,
          reviewCount: review?._count ?? 0,
          trending: r.youtubeViews >= TRENDING_MIN_VIEWS,
          bestSeller: best.has(r.id),
        },
      ];
    }),
  );
});

export const cardInclude = {
  media: { take: 2, orderBy: { position: 'asc' } },
  variants: { where: { active: true }, select: { inventoryItems: { select: { quantity: true, reserved: true } } } },
} satisfies Prisma.ProductInclude;

type CardProduct = Prisma.ProductGetPayload<{ include: typeof cardInclude }>;

export async function toCards(products: CardProduct[]) {
  const stats = await getStats();
  return products.map((p) => ({
    id: p.id,
    slug: p.slug,
    code: p.code,
    title: p.title,
    subtitle: p.subtitle,
    price: Number(p.basePrice),
    compareAtPrice: p.compareAtPrice ? Number(p.compareAtPrice) : null,
    isNew: p.publishedAt ? Date.now() - p.publishedAt.getTime() < 21 * 24 * 60 * 60 * 1000 : false,
    images: p.media.map((m) => ({ url: m.url, alt: m.altText })),
    outOfStock: !p.variants.some((v) => v.inventoryItems.some((i) => i.quantity > i.reserved)),
    stats: stats.get(p.id),
  }));
}

export type ProductCardData = Awaited<ReturnType<typeof toCards>>[number];
