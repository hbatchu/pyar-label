/**
 * Meilisearch client over its REST API (no SDK dependency).
 * When MEILISEARCH_HOST is unset, searchEnabled() is false and callers fall
 * back to Postgres, so local dev works with no search server running.
 */
import type { Prisma } from '@prisma/client';

// Read env lazily so CLI scripts that load dotenv after import still work.
const host = () => (process.env.MEILISEARCH_HOST ?? '').replace(/\/$/, '');
const apiKey = () => process.env.MEILISEARCH_API_KEY ?? '';

export const PRODUCTS_INDEX = 'products';
export const searchEnabled = () => Boolean(host());

async function meili<T = unknown>(path: string, init?: RequestInit): Promise<T> {
  const key = apiKey();
  const res = await fetch(`${host()}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(key ? { Authorization: `Bearer ${key}` } : {}),
      ...(init?.headers ?? {}),
    },
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Meilisearch ${res.status}: ${await res.text().catch(() => '')}`);
  return res.json() as Promise<T>;
}

// ---- Documents -------------------------------------------------------------

export interface ProductDoc {
  id: string;
  slug: string;
  code: string | null;
  title: string;
  subtitle: string | null;
  description: string;
  fabric: string | null;
  workType: string | null;
  colors: string[];
  sizes: string[];
  collections: string[];
  style: string[];
  price: number;
  compareAtPrice: number | null;
  inStock: boolean;
  featured: boolean;
  image: string | null;
  publishedAt: number; // epoch seconds, sortable
}

/** Everything needed to turn a Product row into a search document. */
export const indexInclude = {
  media: { take: 1, orderBy: { position: 'asc' } },
  variants: { where: { active: true }, include: { inventoryItems: true } },
  collections: { include: { collection: { select: { handle: true } } } },
} satisfies Prisma.ProductInclude;

type IndexProduct = Prisma.ProductGetPayload<{ include: typeof indexInclude }>;

export function buildProductDoc(p: IndexProduct): ProductDoc {
  const inStock = p.variants.some((v) =>
    v.inventoryItems.some((ii) => ii.quantity - ii.reserved > 0),
  );
  return {
    id: p.id,
    slug: p.slug,
    code: p.code,
    title: p.title,
    subtitle: p.subtitle,
    description: p.description,
    fabric: p.fabric,
    workType: p.workType,
    colors: Array.from(new Set(p.variants.map((v) => v.color).filter(Boolean) as string[])),
    sizes: Array.from(new Set(p.variants.map((v) => v.size).filter(Boolean) as string[])),
    collections: p.collections.map((c) => c.collection.handle),
    style: p.style,
    price: Number(p.basePrice),
    compareAtPrice: p.compareAtPrice ? Number(p.compareAtPrice) : null,
    inStock,
    featured: p.featured,
    image: p.media[0]?.url ?? null,
    publishedAt: Math.floor((p.publishedAt ?? p.createdAt).getTime() / 1000),
  };
}

// ---- Admin / sync ----------------------------------------------------------

/** Create the index (idempotent) and set its searchable/filterable/sortable fields. */
export async function configureIndex(): Promise<void> {
  await meili('/indexes', {
    method: 'POST',
    body: JSON.stringify({ uid: PRODUCTS_INDEX, primaryKey: 'id' }),
  }).catch(() => {}); // already exists → ignore
  await meili(`/indexes/${PRODUCTS_INDEX}/settings`, {
    method: 'PATCH',
    body: JSON.stringify({
      searchableAttributes: ['code', 'title', 'subtitle', 'description', 'fabric', 'workType', 'colors', 'style'],
      filterableAttributes: ['colors', 'sizes', 'fabric', 'collections', 'style', 'price', 'inStock', 'featured'],
      sortableAttributes: ['price', 'publishedAt'],
      rankingRules: ['words', 'typo', 'proximity', 'attribute', 'sort', 'exactness'],
    }),
  });
}

export async function upsertDocs(docs: ProductDoc[]): Promise<void> {
  if (!host() || docs.length === 0) return;
  await meili(`/indexes/${PRODUCTS_INDEX}/documents`, { method: 'PUT', body: JSON.stringify(docs) });
}

export async function deleteDoc(id: string): Promise<void> {
  if (!host()) return;
  await meili(`/indexes/${PRODUCTS_INDEX}/documents/${id}`, { method: 'DELETE' }).catch(() => {});
}

// ---- Querying --------------------------------------------------------------

export interface MeiliSearchBody {
  q?: string;
  filter?: string[] | string[][];
  facets?: string[];
  sort?: string[];
  page?: number;
  hitsPerPage?: number;
}

export interface MeiliSearchResponse {
  hits: ProductDoc[];
  totalHits: number;
  facetDistribution?: Record<string, Record<string, number>>;
  facetStats?: Record<string, { min: number; max: number }>;
}

export async function searchDocs(body: MeiliSearchBody): Promise<MeiliSearchResponse> {
  return meili<MeiliSearchResponse>(`/indexes/${PRODUCTS_INDEX}/search`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}
