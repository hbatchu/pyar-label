import { notFound } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@/lib/db';
import { queryProducts, parseProductFilters } from '@/lib/product-query';
import { SortSelect } from '@/components/shop/sort-select';
import { ProductFilters } from '@/components/shop/product-filters';
import { whatsappLink } from '@/lib/brand';
import { ProductGrid } from '@/components/shop/product-card';
import { buildMetadata, breadcrumbSchema, SITE_URL } from '@/lib/seo';
import Script from 'next/script';
import type { Metadata } from 'next';

type SP = Record<string, string | string[] | undefined>;

interface PageProps {
  params: { handle: string };
  searchParams: SP;
}

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const c = await prisma.collection.findUnique({ where: { handle: params.handle } });
  if (!c) return buildMetadata({ title: 'Collection', path: `/collections/${params.handle}` });
  // Canonical intentionally omits filter/sort params to avoid duplicate content.
  return buildMetadata({
    title: c.metaTitle ?? c.title,
    description: c.metaDescription ?? c.description ?? undefined,
    path: `/collections/${params.handle}`,
    image: c.heroImage ?? undefined,
  });
}

/** Build a query string from the current params with one key overridden. */
function withParam(sp: SP, key: string, value: string): string {
  const next = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (k === key || v == null) continue;
    (Array.isArray(v) ? v : [v]).forEach((x) => next.append(k, x));
  }
  next.set(key, value);
  return next.toString();
}

export default async function CollectionPage({ params, searchParams }: PageProps) {
  const collection = await prisma.collection.findUnique({ where: { handle: params.handle } });
  if (!collection) notFound();

  const filters = parseProductFilters(searchParams, { collection: collection.handle });
  const result = await queryProducts(filters);

  return (
    <>
      <Script
        id={`crumb-${collection.handle}`}
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            breadcrumbSchema([
              { name: 'Home', url: SITE_URL },
              { name: 'Collections', url: `${SITE_URL}/collections/all` },
              { name: collection.title, url: `${SITE_URL}/collections/${collection.handle}` },
            ]),
          ),
        }}
      />

      {collection.heroImage ? (
        <div
          className="relative h-56 w-full bg-ivory-200 bg-cover bg-center md:h-80"
          style={{ backgroundImage: `url(${collection.heroImage})` }}
        >
          <div className="absolute inset-0 bg-maroon-700/30" />
          <div className="relative flex h-full items-center justify-center text-center text-ivory-100">
            <div>
              <h1 className="font-display text-display-xl">{collection.title}</h1>
              {collection.description && <p className="mt-2 max-w-xl text-sm">{collection.description}</p>}
            </div>
          </div>
        </div>
      ) : (
        <div className="container pt-16 text-center">
          <h1 className="font-display text-display-lg text-maroon-600">{collection.title}</h1>
          {collection.description && (
            <p className="mx-auto mt-3 max-w-xl text-lg text-ink-700">{collection.description}</p>
          )}
        </div>
      )}

      <div className="container py-12">
        {result.total === 0 && !hasFacets(filters) ? (
          <div className="mx-auto max-w-lg py-12 text-center">
            <p className="text-xl">There are no {collection.title.toLowerCase()} in the shop right now.</p>
            <a href={whatsappLink(`Hi PYAR, do you have any ${collection.title}?`)} target="_blank" rel="noopener noreferrer" className="mt-6 inline-block bg-maroon-600 px-8 py-4 text-lg text-ivory-100 hover:bg-maroon-700">Ask us on WhatsApp</a>
            <p className="mt-6"><Link href="/collections/kurta-sets" className="text-maroon-600 underline">See kurta sets meanwhile</Link></p>
          </div>
        ) : (
          <div className="grid gap-10 lg:grid-cols-[220px_1fr]">
            <ProductFilters
              facets={result.facets}
              priceBounds={result.priceBounds}
              selected={{
                colors: filters.colors ?? [],
                fabrics: filters.fabrics ?? [],
                sizes: filters.sizes ?? [],
                minPrice: filters.minPrice,
                maxPrice: filters.maxPrice,
              }}
            />

            <div>
              <div className="mb-6 flex items-center justify-between">
                <div className="text-base text-ink-700">{result.total} {result.total === 1 ? 'piece' : 'pieces'}</div>
                <SortSelect value={filters.sort ?? 'new'} />
              </div>

              {result.products.length > 0 ? (
                <ProductGrid products={result.products} />
              ) : (
                <p className="py-16 text-center text-lg text-ink-700">No pieces match these filters.</p>
              )}

              {result.totalPages > 1 && (
                <nav className="mt-12 flex items-center justify-center gap-4 text-sm">
                  {result.page > 1 && (
                    <a href={`?${withParam(searchParams, 'page', String(result.page - 1))}`} className="link-elegant text-maroon-600">← Previous</a>
                  )}
                  <span className="text-ink-700">Page {result.page} of {result.totalPages}</span>
                  {result.page < result.totalPages && (
                    <a href={`?${withParam(searchParams, 'page', String(result.page + 1))}`} className="link-elegant text-maroon-600">Next →</a>
                  )}
                </nav>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function hasFacets(f: ReturnType<typeof parseProductFilters>) {
  return Boolean(f.colors?.length || f.fabrics?.length || f.sizes?.length || f.minPrice != null || f.maxPrice != null);
}
