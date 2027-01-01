import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // Every crawl of these renders live and wakes the database. Filter /
        // sort / page variants of collections carry a canonical to the clean
        // URL anyway, so crawling them adds nothing for search.
        disallow: [
          '/admin',
          '/admin-login',
          '/account',
          '/cart',
          '/checkout',
          '/login',
          '/register',
          '/search',
          '/api/',
          '/collections/*?',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
