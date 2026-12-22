import Link from 'next/link';
import Image from 'next/image';
import { prisma } from '@/lib/db';
import { updateProduct } from '../actions';
import { Button } from '@/components/ui/button';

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
      <div className="flex items-end justify-between">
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
          className="h-10 w-72 border border-ivory-300 bg-white px-3 text-sm focus:border-maroon-600 focus:outline-none"
        />
      </form>

      <div className="mt-6 overflow-hidden border border-ivory-300 bg-ivory-50">
        <table className="w-full text-sm">
          <thead className="bg-ivory-200 text-left text-xs uppercase tracking-wider text-ink-700">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Price, WhatsApp sales and status</th>
              <th className="px-4 py-3 text-right">Stock</th>
              <th className="px-4 py-3">Variants</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ivory-300">
            {items.map((p) => {
              const stock = p.variants.reduce(
                (s, v) => s + v.inventoryItems.reduce((ss, ii) => ss + Math.max(0, ii.quantity - ii.reserved), 0),
                0,
              );
              return (
                <tr key={p.id} className="hover:bg-ivory-100">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {p.media[0] && (
                        <div className="relative h-12 w-10 flex-shrink-0 overflow-hidden bg-ivory-200">
                          <Image src={p.media[0].url} alt="" fill sizes="40px" className="object-cover" />
                        </div>
                      )}
                      <div>
                        <Link href={`/product/${p.slug}`} className="text-maroon-600 hover:underline">
                          {p.title}
                        </Link>
                        <div className="text-xs text-ink-500">
                          {p.code && <span className="font-medium text-ink-700">{p.code}</span>}
                          {p.code && ' · '}
                          {p.slug}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <form action={updateProduct} className="flex flex-wrap items-end gap-3">
                      <input type="hidden" name="id" value={p.id} />
                      <label className="text-xs">Price (₹)<input name="price" type="number" min="1" step="1" required defaultValue={Number(p.basePrice)} className={`${field} w-24`} /></label>
                      <label className="text-xs">Sold on WhatsApp<input name="offlineUnitsSold" type="number" min="0" step="1" required defaultValue={p.offlineUnitsSold} className={`${field} w-28`} /></label>
                      <label className="text-xs">Status
                        <select name="status" defaultValue={p.status} className={field}>
                          <option value="ACTIVE">Live</option><option value="DRAFT">Draft</option><option value="ARCHIVED">Archived</option>
                        </select>
                      </label>
                      <Button size="sm" variant="secondary">Save</Button>
                    </form>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className={stock <= 2 ? 'text-red-600' : 'text-ink-900'}>{stock}</span>
                  </td>
                  <td className="px-4 py-3 text-xs">{p.variants.length}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-6 text-sm text-ink-700">
        Page {page} of {Math.max(1, Math.ceil(total / take))} · {total} products total
      </div>
    </div>
  );
}
