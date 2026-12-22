import type { Prisma } from '@prisma/client';
import { prisma } from './db';
import { cardInclude, toCards, type ProductCardData } from './catalog';
import { searchEnabled, searchDocs, type MeiliSearchBody } from './search';

export interface ProductFilters {
  q?: string;
  collection?: string; // collection handle to scope within
  colors?: string[];
  fabrics?: string[];
  sizes?: string[];
  minPrice?: number;
  maxPrice?: number;
  sort?: string; // 'relevance' | 'new' | 'price-asc' | 'price-desc'
  page?: number;
  perPage?: number;
}

export interface FacetBucket {
  value: string;
  count: number;
}

export interface ProductQueryResult {
  products: ProductCardData[];
  total: number;
  page: number;
  totalPages: number;
  facets: { colors: FacetBucket[]; fabrics: FacetBucket[]; sizes: FacetBucket[] };
  priceBounds: { min: number; max: number };
  engine: 'meilisearch' | 'postgres';
}

const DEFAULT_PER_PAGE = 24;

type RawParams = Record<string, string | string[] | undefined>;

const asArray = (v: string | string[] | undefined): string[] =>
  v == null ? [] : Array.isArray(v) ? v : [v];
const asNum = (v: string | string[] | undefined): number | undefined => {
  const s = Array.isArray(v) ? v[0] : v;
  const n = s != null && s !== '' ? Number(s) : NaN;
  return Number.isFinite(n) ? n : undefined;
};

/** Turn a Next.js searchParams object into typed ProductFilters. */
export function parseProductFilters(sp: RawParams, opts: { collection?: string } = {}): ProductFilters {
  return {
    q: (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.trim() || undefined,
    collection: opts.collection,
    colors: asArray(sp.colors),
    fabrics: asArray(sp.fabrics),
    sizes: asArray(sp.sizes),
    minPrice: asNum(sp.minPrice),
    maxPrice: asNum(sp.maxPrice),
    sort: (Array.isArray(sp.sort) ? sp.sort[0] : sp.sort) || undefined,
    page: asNum(sp.page) ?? 1,
  };
}

const sortToMeili = (sort?: string): string[] | undefined => {
  switch (sort) {
    case 'price-asc':
      return ['price:asc'];
    case 'price-desc':
      return ['price:desc'];
    case 'new':
      return ['publishedAt:desc'];
    default:
      return undefined; // relevance (text) or default ranking
  }
};

const bucketsFrom = (dist: Record<string, number> = {}): FacetBucket[] =>
  Object.entries(dist)
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));

const quote = (v: string) => JSON.stringify(v);

/** Unified product query: Meilisearch when configured, else Postgres. */
export async function queryProducts(filters: ProductFilters): Promise<ProductQueryResult> {
  const page = Math.max(1, filters.page ?? 1);
  const perPage = filters.perPage ?? DEFAULT_PER_PAGE;

  if (searchEnabled()) {
    try {
      return await queryMeili(filters, page, perPage);
    } catch {
      // Search server unreachable — degrade to Postgres rather than error out.
    }
  }
  return queryPostgres(filters, page, perPage);
}

// ---- Meilisearch -----------------------------------------------------------

async function queryMeili(
  filters: ProductFilters,
  page: number,
  perPage: number,
): Promise<ProductQueryResult> {
  const filter: string[] = [];
  if (filters.collection) filter.push(`collections = ${quote(filters.collection)}`);
  if (filters.colors?.length) filter.push(`colors IN [${filters.colors.map(quote).join(', ')}]`);
  if (filters.fabrics?.length) filter.push(`fabric IN [${filters.fabrics.map(quote).join(', ')}]`);
  if (filters.sizes?.length) filter.push(`sizes IN [${filters.sizes.map(quote).join(', ')}]`);
  if (filters.minPrice != null) filter.push(`price >= ${filters.minPrice}`);
  if (filters.maxPrice != null) filter.push(`price <= ${filters.maxPrice}`);

  const body: MeiliSearchBody = {
    q: filters.q ?? '',
    filter,
    facets: ['colors', 'fabric', 'sizes', 'price'],
    sort: sortToMeili(filters.sort),
    page,
    hitsPerPage: perPage,
  };
  const res = await searchDocs(body);

  // Preserve Meili's ranking, but render cards from DB data (stats, stock, images).
  const ids = res.hits.map((h) => h.id);
  const products = await cardsByIds(ids);

  return {
    products,
    total: res.totalHits,
    page,
    totalPages: Math.max(1, Math.ceil(res.totalHits / perPage)),
    facets: {
      colors: bucketsFrom(res.facetDistribution?.colors),
      fabrics: bucketsFrom(res.facetDistribution?.fabric),
      sizes: bucketsFrom(res.facetDistribution?.sizes),
    },
    priceBounds: {
      min: Math.floor(res.facetStats?.price?.min ?? 0),
      max: Math.ceil(res.facetStats?.price?.max ?? 0),
    },
    engine: 'meilisearch',
  };
}

/** Fetch display cards for a list of ids, preserving the given order. */
async function cardsByIds(ids: string[]): Promise<ProductCardData[]> {
  if (ids.length === 0) return [];
  const rows = await prisma.product.findMany({ where: { id: { in: ids } }, include: cardInclude });
  const cards = await toCards(rows);
  const byId = new Map(cards.map((c) => [c.id, c]));
  return ids.map((id) => byId.get(id)).filter(Boolean) as ProductCardData[];
}

// ---- Postgres fallback -----------------------------------------------------

function textWhere(q: string): Prisma.ProductWhereInput {
  return {
    OR: [
      { code: { contains: q, mode: 'insensitive' } },
      { title: { contains: q, mode: 'insensitive' } },
      { subtitle: { contains: q, mode: 'insensitive' } },
      { description: { contains: q, mode: 'insensitive' } },
      { workType: { contains: q, mode: 'insensitive' } },
      { fabric: { contains: q, mode: 'insensitive' } },
      { variants: { some: { color: { contains: q, mode: 'insensitive' } } } },
    ],
  };
}

const PG_SORT: Record<string, Prisma.ProductOrderByWithRelationInput> = {
  new: { publishedAt: 'desc' },
  'price-asc': { basePrice: 'asc' },
  'price-desc': { basePrice: 'desc' },
};

async function queryPostgres(
  filters: ProductFilters,
  page: number,
  perPage: number,
): Promise<ProductQueryResult> {
  // Base scope: active + collection + text — used for facet options.
  const baseWhere: Prisma.ProductWhereInput = {
    status: 'ACTIVE',
    ...(filters.collection
      ? { collections: { some: { collection: { handle: filters.collection } } } }
      : {}),
    ...(filters.q ? textWhere(filters.q) : {}),
  };

  // Applied facet filters narrow the result list.
  const andFilters: Prisma.ProductWhereInput[] = [];
  if (filters.fabrics?.length) andFilters.push({ fabric: { in: filters.fabrics } });
  if (filters.colors?.length)
    andFilters.push({ variants: { some: { color: { in: filters.colors } } } });
  if (filters.sizes?.length)
    andFilters.push({ variants: { some: { size: { in: filters.sizes } } } });
  if (filters.minPrice != null) andFilters.push({ basePrice: { gte: filters.minPrice } });
  if (filters.maxPrice != null) andFilters.push({ basePrice: { lte: filters.maxPrice } });

  const where: Prisma.ProductWhereInput = andFilters.length
    ? { AND: [baseWhere, ...andFilters] }
    : baseWhere;

  const [items, total, baseSet] = await Promise.all([
    prisma.product.findMany({
      where,
      include: cardInclude,
      orderBy: PG_SORT[filters.sort ?? 'new'] ?? PG_SORT.new,
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.product.count({ where }),
    prisma.product.findMany({
      where: baseWhere,
      select: {
        basePrice: true,
        fabric: true,
        variants: { where: { active: true }, select: { color: true, size: true } },
      },
    }),
  ]);

  // Build facet buckets + price bounds from the base set, in JS (catalog is small).
  const colorCount = new Map<string, number>();
  const fabricCount = new Map<string, number>();
  const sizeCount = new Map<string, number>();
  let min = Infinity;
  let max = 0;
  for (const p of baseSet) {
    const price = Number(p.basePrice);
    if (price < min) min = price;
    if (price > max) max = price;
    if (p.fabric) fabricCount.set(p.fabric, (fabricCount.get(p.fabric) ?? 0) + 1);
    const colors = new Set(p.variants.map((v) => v.color).filter(Boolean) as string[]);
    const sizes = new Set(p.variants.map((v) => v.size).filter(Boolean) as string[]);
    colors.forEach((c) => colorCount.set(c, (colorCount.get(c) ?? 0) + 1));
    sizes.forEach((s) => sizeCount.set(s, (sizeCount.get(s) ?? 0) + 1));
  }
  const toBuckets = (m: Map<string, number>): FacetBucket[] =>
    [...m.entries()]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));

  return {
    products: await toCards(items),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
    facets: { colors: toBuckets(colorCount), fabrics: toBuckets(fabricCount), sizes: toBuckets(sizeCount) },
    priceBounds: { min: Number.isFinite(min) ? Math.floor(min) : 0, max: Math.ceil(max) },
    engine: 'postgres',
  };
}
