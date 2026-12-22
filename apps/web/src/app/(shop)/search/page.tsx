import Link from 'next/link';
import { ProductGrid } from '@/components/shop/product-card';
import { ProductFilters } from '@/components/shop/product-filters';
import { SortSelect } from '@/components/shop/sort-select';
import { queryProducts, parseProductFilters } from '@/lib/product-query';
import { buildMetadata } from '@/lib/seo';
import type { Metadata } from 'next';

export const metadata: Metadata = buildMetadata({ title: 'Search', path: '/search', noIndex: true });
export const dynamic = 'force-dynamic';

type SP = Record<string, string | string[] | undefined>;

export default async function SearchPage({ searchParams }: { searchParams: SP }) {
  const filters = parseProductFilters(searchParams);
  const q = filters.q ?? '';
  const result = q || hasFacets(filters) ? await queryProducts(filters) : null;

  return (
    <div className="container py-12">
      <h1 className="font-display text-display-lg text-maroon-600">Search</h1>
      <form className="mt-6" action="/search">
        <input
          name="q"
          aria-label="Search products"
          defaultValue={q}
          placeholder="Search by name, colour or code (e.g. AR001)"
          className="w-full border-b border-ink-500 bg-transparent px-2 py-3 font-serif text-xl placeholder:text-ink-500 focus:border-maroon-600 focus:outline-none"
          autoFocus
        />
      </form>

      {result && (
        <>
          <p className="mt-4 text-sm text-ink-700">
            {result.total} result{result.total === 1 ? '' : 's'}
            {q && (
              <>
                {' '}for <strong>&ldquo;{q}&rdquo;</strong>
              </>
            )}
          </p>

          <div className="mt-8 grid gap-10 lg:grid-cols-[220px_1fr]">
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
              <div className="mb-6 flex items-center justify-end">
                <SortSelect value={filters.sort ?? 'relevance'} withRelevance />
              </div>
              {result.products.length > 0 ? (
                <ProductGrid products={result.products} />
              ) : (
                <div className="py-16 text-center">
                  <p className="text-xl text-ink-800">Nothing matched your search.</p>
                  <p className="mt-3">
                    <Link href="/collections/all" className="text-maroon-600 underline">
                      Browse everything
                    </Link>
                  </p>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function hasFacets(f: ReturnType<typeof parseProductFilters>) {
  return Boolean(f.colors?.length || f.fabrics?.length || f.sizes?.length || f.minPrice != null || f.maxPrice != null);
}
