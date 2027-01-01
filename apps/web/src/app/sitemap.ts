import type { MetadataRoute } from 'next';
import { prisma } from '@/lib/db';
import { SITE_URL } from '@/lib/seo';

// Generated at request time (it queries the DB), never prerendered at build —
// the serverless DB may be paused during the build.
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, collections, pages, posts] = await Promise.all([
    prisma.product.findMany({
      where: { status: 'ACTIVE' },
      select: { slug: true, updatedAt: true },
      take: 5000,
    }),
    prisma.collection.findMany({
      where: { active: true },
      select: { handle: true, updatedAt: true },
    }),
    prisma.page.findMany({
      where: { published: true },
      select: { slug: true, updatedAt: true },
    }),
    prisma.post.findMany({
      where: { published: true, publishedAt: { lte: new Date() } },
      select: { slug: true, updatedAt: true },
      take: 5000,
    }),
  ]);

  const now = new Date();
  const base: MetadataRoute.Sitemap = [
    { url: SITE_URL,                         lastModified: now, changeFrequency: 'daily',  priority: 1.0 },
    { url: `${SITE_URL}/collections/all`,    lastModified: now, changeFrequency: 'daily',  priority: 0.9 },
    { url: `${SITE_URL}/blog`,               lastModified: now, changeFrequency: 'weekly', priority: 0.6 },
    { url: `${SITE_URL}/giveaway`,           lastModified: now, changeFrequency: 'weekly', priority: 0.6 },
  ];

  return [
    ...base,
    ...collections.map((c) => ({
      url: `${SITE_URL}/collections/${c.handle}`,
      lastModified: c.updatedAt,
      changeFrequency: 'daily' as const,
      priority: 0.8,
    })),
    ...products.map((p) => ({
      url: `${SITE_URL}/product/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
    ...posts.map((p) => ({
      url: `${SITE_URL}/blog/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    })),
    ...pages.map((p) => ({
      url: `${SITE_URL}/pages/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: 'monthly' as const,
      priority: 0.3,
    })),
  ];
}
