import Link from 'next/link';
import Image from 'next/image';
import { prisma } from '@/lib/db';
import { updateProduct } from '../actions';
import { Button } from '@/components/ui/button';
import { ProductImageUploader } from '@/components/admin/product-image-uploader';

export const dynamic = 'force-dynamic';

const field = 'mt-1 block h-9 border border-ivory-400 bg-white px-2 text-sm';

export default async function AdminProductsPage({ searchParams }: { searchParams: { q?: string; page?: string } }) {
  const page = Math.max(1, Number(searchParams.page ?? 1));
  const take = 25;
  const where = searchParams.q
    ? {
        OR: [
          { title: { contains: searchParams.q, mode: 'insensitive' as const } },
          { code: { contains: searchParams.q, mode: 'insensitive' as const } },
        ],
      }
    : {};
  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: { media: { take: 1, orderBy: { position: 'asc' } }, variants: { include: { inventoryItems: true } } },
      orderBy: { updatedAt: 'desc' },
      skip: (page - 1) * take,
      take,
    }),
    prisma.product.count({ where }),
  ]);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-3xl text-maroon-600">Products</h1>
        <Link href="/admin/products/new">
          <Button size="sm" variant="primary">+ Add product</Button>
        </Link>
      </div>

      <form className="mt-6">
        <input
          name="q"
          defaultValue={searchParams.q ?? ''}
          placeholder="Search by title or code…"
          className="h-11 w-full max-w-md border border-ivory-300 bg-white px-3 text-sm focus:border-maroon-600 focus:outline-none"
        />
      </form>

      <ul className="mt-6 space-y-3">
        {items.map((p) => {
          const stock = p.variants.reduce(
            (s, v) => s + v.inventoryItems.reduce((ss, ii) => ss + Math.max(0, ii.quantity - ii.reserved), 0),
            0,
          );
          return (
            <li key={p.id} className="border border-ivory-300 bg-ivory-50 p-4">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                {/* Identity */}
                <div className="flex items-start gap-3 lg:w-72 lg:flex-shrink-0">
                  {p.media[0] && (
                    <div className="relative h-16 w-12 flex-shrink-0 overflow-hidden bg-ivory-200">
                      <Image src={p.media[0].url} alt="" fill sizes="48px" className="object-cover" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <a
                      href={`/product/${p.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-maroon-600 hover:underline"
                    >
                      {p.title}
                    </a>
                    <div className="mt-0.5 break-words text-xs text-ink-500">
                      {p.code && <span className="font-medium text-ink-700">{p.code}</span>}
                      {p.code && ' · '}
                      {p.slug}
                    </div>
                    <div className="mt-1 text-xs text-ink-500">
                      Stock{' '}
                      <span className={stock <= 2 ? 'font-semibold text-red-600' : 'text-ink-800'}>{stock}</span> ·{' '}
                      {p.variants.length} size{p.variants.length === 1 ? '' : 's'}
                    </div>
                    <Link href={`/admin/products/${p.id}`} className="mt-1 inline-block text-xs font-medium text-maroon-600 hover:underline">
                      Edit description &amp; sizes →
                    </Link>
                  </div>
                </div>

                {/* Edit + images */}
                <div className="flex-1 space-y-3">
                  <form action={updateProduct} className="flex flex-wrap items-end gap-3">
                    <input type="hidden" name="id" value={p.id} />
                    <label className="text-xs">
                      Price (₹)
                      <input name="price" type="number" min="1" step="1" required defaultValue={Number(p.basePrice)} className={`${field} w-24`} />
                    </label>
                    <label className="text-xs">
                      Sold on WhatsApp
                      <input name="offlineUnitsSold" type="number" min="0" step="1" required defaultValue={p.offlineUnitsSold} className={`${field} w-28`} />
                    </label>
                    <label className="text-xs">
                      Status
                      <select name="status" defaultValue={p.status} className={field}>
                        <option value="ACTIVE">Live</option>
                        <option value="DRAFT">Draft</option>
                        <option value="ARCHIVED">Archived</option>
                      </select>
                    </label>
                    <Button size="sm" variant="secondary">Save</Button>
                  </form>

                  <div className="border-t border-ivory-200 pt-3">
                    <ProductImageUploader productId={p.id} compact />
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-6 text-sm text-ink-700">
        Page {page} of {Math.max(1, Math.ceil(total / take))} · {total} products total
      </div>
    </div>
  );
}
