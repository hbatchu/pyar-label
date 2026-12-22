import type { Metadata } from 'next';
import { WHATSAPP_NUMBER, YOUTUBE_URL } from './brand';

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://pyarthelabel.com';
export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME ?? 'PYAR The Ethnic Label';
export const DEFAULT_DESCRIPTION =
  'Kurta sets, dresses and anarkalis for women, from ₹1,000. Mul chanderi, cotton and embroidered styles with free shipping across India.';

export const absoluteUrl = (url: string) => (url.startsWith('/') ? `${SITE_URL}${url}` : url);

/**
 * Build Next.js Metadata with the full SEO payload: canonical, OpenGraph,
 * Twitter card, robots. Pass product-specific overrides from each page.
 */
export function buildMetadata(opts: {
  title: string;
  description?: string;
  path?: string;
  image?: string;
  type?: 'website' | 'article' | 'product';
  keywords?: string[];
  noIndex?: boolean;
}): Metadata {
  const url = `${SITE_URL}${opts.path ?? ''}`;
  const description = opts.description ?? DEFAULT_DESCRIPTION;
  const image = opts.image ?? `${SITE_URL}/og-default.jpg`;
  const alreadyBranded = opts.title === SITE_NAME || opts.title.toLowerCase().includes('pyar');
  const fullTitle = alreadyBranded ? opts.title : `${opts.title} | ${SITE_NAME}`;

  return {
    title: fullTitle,
    description,
    keywords: opts.keywords,
    metadataBase: new URL(SITE_URL),
    alternates: { canonical: url },
    openGraph: {
      title: fullTitle,
      description,
      url,
      siteName: SITE_NAME,
      locale: 'en_IN',
      type: (opts.type === 'product' ? 'website' : opts.type) ?? 'website',
      images: [{ url: image, width: 1200, height: 630, alt: opts.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [image],
    },
    robots: opts.noIndex
      ? { index: false, follow: false }
      : { index: true, follow: true, googleBot: { 'max-image-preview': 'large' } },
  };
}

/**
 * JSON-LD helpers (schema.org). Inject with <script type="application/ld+json">.
 */
export const orgSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: SITE_NAME,
  url: SITE_URL,
  logo: `${SITE_URL}/images/logo.jpg`,
  sameAs: [
    YOUTUBE_URL,
  ],
  contactPoint: {
    '@type': 'ContactPoint',
    telephone: `+${WHATSAPP_NUMBER}`,
    contactType: 'customer service',
    areaServed: 'IN',
    availableLanguage: ['en', 'hi'],
  },
});

export const websiteSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE_NAME,
  url: SITE_URL,
  potentialAction: {
    '@type': 'SearchAction',
    target: `${SITE_URL}/search?q={search_term_string}`,
    'query-input': 'required name=search_term_string',
  },
});

export interface ProductSchemaInput {
  name: string;
  description: string;
  slug: string;
  images: string[];
  price: number;
  compareAtPrice?: number | null;
  sku: string;
  availability: 'InStock' | 'OutOfStock' | 'PreOrder';
  ratingValue?: number;
  reviewCount?: number;
  brand?: string;
  color?: string | null;
  material?: string | null;
}

export const productSchema = (p: ProductSchemaInput) => ({
  '@context': 'https://schema.org',
  '@type': 'Product',
  name: p.name,
  description: p.description,
  image: p.images.map(absoluteUrl),
  sku: p.sku,
  brand: { '@type': 'Brand', name: p.brand ?? 'Pyar' },
  ...(p.color && { color: p.color }),
  ...(p.material && { material: p.material }),
  offers: {
    '@type': 'Offer',
    url: `${SITE_URL}/product/${p.slug}`,
    priceCurrency: 'INR',
    price: p.price.toFixed(2),
    availability: `https://schema.org/${p.availability}`,
    ...(p.compareAtPrice && { priceValidUntil: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10) }),
  },
  ...(p.ratingValue && p.reviewCount
    ? {
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: p.ratingValue.toFixed(1),
          reviewCount: p.reviewCount,
        },
      }
    : {}),
});

export const articleSchema = (a: {
  title: string;
  description?: string | null;
  slug: string;
  image?: string | null;
  author?: string | null;
  publishedAt?: Date | null;
  updatedAt?: Date | null;
}) => ({
  '@context': 'https://schema.org',
  '@type': 'BlogPosting',
  headline: a.title,
  ...(a.description && { description: a.description }),
  ...(a.image && { image: [absoluteUrl(a.image)] }),
  url: `${SITE_URL}/blog/${a.slug}`,
  mainEntityOfPage: `${SITE_URL}/blog/${a.slug}`,
  datePublished: (a.publishedAt ?? new Date()).toISOString(),
  dateModified: (a.updatedAt ?? a.publishedAt ?? new Date()).toISOString(),
  author: { '@type': a.author ? 'Person' : 'Organization', name: a.author ?? SITE_NAME },
  publisher: {
    '@type': 'Organization',
    name: SITE_NAME,
    logo: { '@type': 'ImageObject', url: `${SITE_URL}/images/logo.jpg` },
  },
});

export const breadcrumbSchema = (items: Array<{ name: string; url: string }>) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: it.name,
    item: it.url,
  })),
});
