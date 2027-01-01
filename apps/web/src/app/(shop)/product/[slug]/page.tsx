import { notFound } from 'next/navigation';
import Link from 'next/link';
import Script from 'next/script';
import { prisma } from '@/lib/db';
import { buildMetadata, productSchema, breadcrumbSchema, SITE_URL } from '@/lib/seo';
import { formatInr, priceDisplay } from '@/lib/format';
import { cardInclude, getStats, toCards } from '@/lib/catalog';
import { whatsappLink } from '@/lib/brand';
import { Reviews } from '@/components/shop/reviews';
import { ProductGallery } from '@/components/shop/product-gallery';
import { Badges, Stars } from '@/components/shop/social-proof';
import { WishlistButton } from '@/components/shop/wishlist-button';
import { AddToCart } from '@/components/shop/add-to-cart';
import { ProductGrid } from '@/components/shop/product-card';
import { RecentlyViewed, TrackRecentlyViewed } from '@/components/shop/recently-viewed';
import { isFlagEnabled } from '@/lib/flags';
import type { Metadata } from 'next';

// Cached and served from the CDN. Refreshed on a timer, when an admin saves a
// change, and when checkout holds / a failed payment releases stock.
export const revalidate = 600;

/**
 * Pre-build active products at deploy time. Without this, Next 14 renders a
 * dynamic-segment page on every request (no CDN caching). Products added later
 * are built on first visit and then cached like the rest.
 */
export async function generateStaticParams() {
  try {
    const rows = await prisma.product.findMany({ where: { status: 'ACTIVE' }, select: { slug: true } });
    return rows.map((r) => ({ slug: r.slug }));
  } catch (err) {
    console.error('[product] generateStaticParams: DB unreachable, building on demand', err);
    return [];
  }
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await prisma.product.findUnique({
    where: { slug: params.slug },
    include: { media: { take: 1, orderBy: { position: 'asc' } } },
  });
  if (!p) return buildMetadata({ title: 'Product not found', path: `/product/${params.slug}`, noIndex: true });
  return buildMetadata({
    title: p.metaTitle ?? p.title,
    description: p.metaDescription ?? p.description.slice(0, 160),
    path: `/product/${params.slug}`,
    image: p.ogImage ?? p.media[0]?.url,
    type: 'product',
  });
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const product = await prisma.product.findUnique({
    where: { slug: params.slug },
    include: {
      media: { orderBy: { position: 'asc' } },
      variants: {
        where: { active: true },
        include: { inventoryItems: true },
        orderBy: { position: 'asc' },
      },
      reviews: { where: { approved: true, isSample: false } },
      categories: { include: { category: true } },
    },
  });
  if (!product || product.status !== 'ACTIVE') notFound();

  const totalStock = product.variants.reduce(
    (s, v) => s + v.inventoryItems.reduce((ss, ii) => ss + Math.max(0, ii.quantity - ii.reserved), 0),
    0,
  );
  const inStock = totalStock > 0;
  const stats = (await getStats()).get(product.id);
  const rating =
    product.reviews.length > 0
      ? product.reviews.reduce((s, r) => s + r.rating, 0) / product.reviews.length
      : undefined;

  const showRecentlyViewed = await isFlagEnabled('recently_viewed');

  const related = await prisma.product.findMany({
    where: {
      status: 'ACTIVE',
      id: { not: product.id },
      categories: { some: { categoryId: { in: product.categories.map((c) => c.categoryId) } } },
    },
    include: cardInclude,
    take: 4,
  });

  return (
    <>
      <Script
        id={`crumb-${product.slug}`}
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            breadcrumbSchema([
              { name: 'Home', url: SITE_URL },
              { name: product.categories[0]?.category.name ?? 'Shop', url: `${SITE_URL}/collections/${product.categories[0]?.category.slug ?? 'all'}` },
              { name: product.title, url: `${SITE_URL}/product/${product.slug}` },
            ]),
          ),
        }}
      />
      <Script
        id={`product-${product.slug}`}
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            productSchema({
              name: product.title,
              description: product.description,
              slug: product.slug,
              images: product.media.map((m) => m.url),
              price: Number(product.basePrice),
              compareAtPrice: product.compareAtPrice ? Number(product.compareAtPrice) : null,
              sku: product.variants[0]?.sku ?? product.id,
              availability: inStock ? 'InStock' : 'OutOfStock',
              ratingValue: rating,
              reviewCount: product.reviews.length || undefined,
              color: product.variants[0]?.color,
              material: product.fabric,
            }),
          ),
        }}
      />

      <div className="container py-8">
        <nav className="mb-6 text-xs text-ink-700">
          <Link href="/" className="hover:text-maroon-600">Home</Link>
          <span className="mx-2">/</span>
          <Link
            href={`/collections/${product.categories[0]?.category.slug ?? 'all'}`}
            className="hover:text-maroon-600"
          >
            {product.categories[0]?.category.name ?? 'Shop'}
          </Link>
          <span className="mx-2">/</span>
          <span className="text-ink-800">{product.title}</span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-[1.1fr,1fr]">
          {/* Gallery */}
          <ProductGallery
            title={product.title}
            images={product.media.map((m) => ({ id: m.id, url: m.url, alt: m.altText ?? product.title }))}
          />

          {/* Details */}
          <div className="lg:sticky lg:top-36 lg:self-start">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Badges stats={stats} />
              {product.code && (
                <span className="rounded-full bg-ivory-200 px-3 py-1 text-xs font-medium tracking-wider text-ink-700">
                  Code: {product.code}
                </span>
              )}
            </div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="font-display text-4xl leading-tight text-maroon-600 lg:text-5xl">{product.title}</h1>
                {product.subtitle && <p className="mt-2 text-lg text-ink-700">{product.subtitle}</p>}
              </div>
              <WishlistButton productId={product.id} title={product.title} />
            </div>
            {stats && stats.rating !== null && (
              <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-base">
                <a href="#reviews" className="inline-flex items-center gap-2 hover:underline">
                  <Stars rating={stats.rating} className="h-5 w-5" /> {stats.rating.toFixed(1)}, {stats.reviewCount} {stats.reviewCount === 1 ? 'review' : 'reviews'}
                </a>
              </p>
            )}

            {(() => {
              const d = priceDisplay(Number(product.basePrice), product.compareAtPrice ? Number(product.compareAtPrice) : null);
              return (
                <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-3xl font-semibold text-maroon-600">{formatInr(d.price)}</span>
                  <span className="text-base text-ink-500 line-through">{formatInr(d.mrp)}</span>
                  <span className="rounded bg-sage-100 px-2 py-0.5 text-xs font-semibold text-sage-500">
                    Save {formatInr(d.save)} ({d.percent}% off)
                  </span>
                </div>
              );
            })()}
            <p className="mt-1 text-base text-ink-700">Includes all taxes and free shipping</p>

            <div className="my-6 border-t border-ivory-300" />

            <AddToCart
              variants={product.variants.map((v) => {
                const available = v.inventoryItems.reduce((s, ii) => s + Math.max(0, ii.quantity - ii.reserved), 0);
                return {
                  id: v.id,
                  title: v.title,
                  color: v.color,
                  size: v.size,
                  price: Number(v.price),
                  available,
                  inStock: available > 0,
                };
              })}
            />

            {/* Spec table */}
            <dl className="mt-8 grid grid-cols-[auto,1fr] gap-x-6 gap-y-3 text-base">
              {product.fabric && (
                <>
                  <dt className="text-ink-700">Fabric</dt>
                  <dd className="text-ink-900">{product.fabric}</dd>
                </>
              )}
              {product.workType && (
                <>
                  <dt className="text-ink-700">Craft</dt>
                  <dd className="text-ink-900">{product.workType}</dd>
                </>
              )}
              {product.occasion.length > 0 && (
                <>
                  <dt className="text-ink-700">Occasion</dt>
                  <dd className="text-ink-900">{product.occasion.join(', ')}</dd>
                </>
              )}
            </dl>

            {/* Description accordion */}
            <details className="group mt-6 border-t border-ivory-300 py-4" open>
              <summary className="flex cursor-pointer list-none items-center justify-between font-display text-xl text-ink-900">
                Description
                <span className="transition-transform group-open:rotate-45 text-xl">+</span>
              </summary>
              <div className="mt-4 text-base text-ink-700">
                <p className="whitespace-pre-line">{product.description}</p>
              </div>
            </details>

            {product.careInstructions && (
              <details className="group border-t border-ivory-300 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between font-display text-xl text-ink-900">
                  Care Instructions
                  <span className="transition-transform group-open:rotate-45 text-xl">+</span>
                </summary>
                <p className="mt-4 whitespace-pre-line text-sm text-ink-700">{product.careInstructions}</p>
              </details>
            )}

            <details className="group border-y border-ivory-300 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between font-display text-xl text-ink-900">
                Shipping and help
                <span className="transition-transform group-open:rotate-45 text-xl">+</span>
              </summary>
              <div className="mt-4 space-y-2 text-base text-ink-700">
                <p>Free shipping across India on every order.</p>
                <p>Questions about delivery or exchanges? <a className="text-maroon-600 underline" href={whatsappLink(`Hi PYAR, I have a question about ${product.title}.`)} target="_blank" rel="noopener noreferrer">Ask us on WhatsApp</a>.</p>
                {product.youtubeId && <p><a className="text-maroon-600 underline" href={`https://www.youtube.com/shorts/${product.youtubeId}`} target="_blank" rel="noopener noreferrer">Watch this piece on YouTube</a></p>}
              </div>
            </details>

            <div className="mt-6 flex items-center gap-4 text-xs text-ink-700">
              <span>SKU: {product.variants[0]?.sku ?? product.id.slice(-6).toUpperCase()}</span>
              {product.hsnCode && <span>HSN: {product.hsnCode}</span>}
            </div>
          </div>
        </div>

        <Reviews productId={product.id} productCode={product.code} />

        {related.length > 0 && (
          <section className="mt-24">
            <h2 className="mb-8 font-display text-4xl text-maroon-600">You may also like</h2>
            <ProductGrid
              products={await toCards(related)}
            />
          </section>
        )}

        {showRecentlyViewed && <RecentlyViewed excludeId={product.id} />}

        {/* Clearance for the sticky mobile Add to bag bar */}
        <div className="h-24 md:hidden" aria-hidden />
      </div>
      {showRecentlyViewed && <TrackRecentlyViewed productId={product.id} />}
    </>
  );
}
