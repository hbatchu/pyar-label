import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { Button } from '@/components/ui/button';
import { ProductImageUploader } from '@/components/admin/product-image-uploader';
import { updateProductDetails, addProductSize, restockVariant } from '../../actions';

export const dynamic = 'force-dynamic';

const field =
  'mt-1 block w-full border border-ivory-400 bg-white px-3 py-2 text-sm focus:border-maroon-600 focus:outline-none';
const labelCls = 'block text-sm font-medium text-ink-800';

export default async function EditProductPage({ params }: { params: { id: string } }) {
  const product = await prisma.product.findUnique({
    where: { id: params.id },
    include: {
      variants: { include: { inventoryItems: true }, orderBy: { position: 'asc' } },
      media: { orderBy: { position: 'asc' } },
    },
  });
  if (!product) notFound();

  return (
    <div className="max-w-3xl space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl text-maroon-600">Edit product</h1>
          <p className="mt-1 text-sm text-ink-500">
            {product.code ? `${product.code} · ` : ''}
            <a href={`/product/${product.slug}`} target="_blank" rel="noopener noreferrer" className="text-maroon-600 hover:underline">
              View on site ↗
            </a>
          </p>
        </div>
        <Link href="/admin/products" className="text-sm text-maroon-600 hover:underline">
          ← Back to products
        </Link>
      </div>

      {/* ---- Details (description etc.) ---- */}
      <form action={updateProductDetails} className="space-y-5 border border-ivory-300 bg-ivory-50 p-6">
        <h2 className="font-serif text-lg text-ink-900">Details</h2>
        <input type="hidden" name="id" value={product.id} />
        <div className="grid gap-5 sm:grid-cols-2">
          <label className={`${labelCls} sm:col-span-2`}>
            Title *
            <input name="title" required maxLength={160} defaultValue={product.title} className={field} />
          </label>
          <label className={`${labelCls} sm:col-span-2`}>
            Subtitle
            <input name="subtitle" maxLength={160} defaultValue={product.subtitle ?? ''} className={field} />
          </label>
          <label className={`${labelCls} sm:col-span-2`}>
            Description *
            <textarea name="description" required rows={6} minLength={5} defaultValue={product.description} className={field} />
          </label>
          <label className={`${labelCls} sm:col-span-2`}>
            Care instructions
            <textarea name="careInstructions" rows={3} defaultValue={product.careInstructions ?? ''} className={field} />
          </label>
          <label className={labelCls}>
            Fabric
            <input name="fabric" maxLength={120} defaultValue={product.fabric ?? ''} className={field} />
          </label>
          <label className={labelCls}>
            Work / embellishment
            <input name="workType" maxLength={120} defaultValue={product.workType ?? ''} className={field} />
          </label>
          <label className={labelCls}>
            Price (₹) *
            <input name="price" type="number" min="1" step="1" required defaultValue={Number(product.basePrice)} className={field} />
          </label>
          <label className={labelCls}>
            Compare-at price (₹)
            <input name="compareAtPrice" type="number" min="0" step="1" defaultValue={product.compareAtPrice ? Number(product.compareAtPrice) : ''} className={field} />
          </label>
          <label className={labelCls}>
            Status *
            <select name="status" defaultValue={product.status} className={field}>
              <option value="ACTIVE">Live</option>
              <option value="DRAFT">Draft (hidden)</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </label>
          <label className="mt-7 flex items-center gap-2 text-sm text-ink-800">
            <input name="featured" type="checkbox" defaultChecked={product.featured} className="h-4 w-4" />
            Feature on the homepage
          </label>
        </div>
        <Button type="submit" variant="primary">Save details</Button>
      </form>

      {/* ---- Per-size inventory ---- */}
      <section className="border border-ivory-300 bg-ivory-50 p-6">
        <h2 className="font-serif text-lg text-ink-900">Sizes &amp; stock</h2>
        <p className="mt-1 text-sm text-ink-500">Set the on-hand quantity for each size, or add a new size.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-ink-700">
              <tr>
                <th className="py-2">Size</th>
                <th className="py-2">SKU</th>
                <th className="py-2 text-right">Available</th>
                <th className="py-2 text-right">Set on-hand</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-300">
              {product.variants.map((v) => {
                const item = v.inventoryItems[0];
                const available = v.inventoryItems.reduce((s, ii) => s + Math.max(0, ii.quantity - ii.reserved), 0);
                return (
                  <tr key={v.id}>
                    <td className="py-3 font-medium">{v.size ?? v.title}</td>
                    <td className="py-3 text-xs text-ink-700">{v.sku}</td>
                    <td className={`py-3 text-right font-semibold ${available <= 2 ? 'text-red-600' : ''}`}>{available}</td>
                    <td className="py-3">
                      {item ? (
                        <form action={restockVariant} className="flex items-center justify-end gap-2">
                          <input type="hidden" name="itemId" value={item.id} />
                          <input
                            type="number"
                            name="quantity"
                            defaultValue={item.quantity}
                            min={0}
                            max={100000}
                            aria-label={`Set on-hand quantity for ${v.sku}`}
                            className="w-20 border border-ivory-400 bg-white px-2 py-1 text-right text-sm"
                          />
                          <button className="bg-maroon-600 px-3 py-1 text-xs font-semibold text-ivory-100 hover:bg-maroon-700">Save</button>
                        </form>
                      ) : (
                        <span className="block text-right text-xs text-ink-400">no stock row</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <form action={addProductSize} className="mt-5 flex flex-wrap items-end gap-3 border-t border-ivory-300 pt-5">
          <input type="hidden" name="productId" value={product.id} />
          <label className="text-xs">
            New size
            <input name="size" required maxLength={30} placeholder="e.g. S" className="mt-1 block h-9 w-28 border border-ivory-400 bg-white px-2 text-sm" />
          </label>
          <label className="text-xs">
            Quantity
            <input name="quantity" type="number" min="0" step="1" required defaultValue={6} className="mt-1 block h-9 w-28 border border-ivory-400 bg-white px-2 text-right text-sm" />
          </label>
          <Button type="submit" variant="secondary" size="sm">Add size</Button>
        </form>
      </section>

      {/* ---- Images ---- */}
      <section className="border border-ivory-300 bg-ivory-50 p-6">
        <h2 className="font-serif text-lg text-ink-900">Photos</h2>
        <div className="mt-3">
          <ProductImageUploader productId={product.id} />
        </div>
        {product.media.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {product.media.map((m) => (
              <div key={m.id} className="relative h-24 w-20 overflow-hidden border border-ivory-300 bg-ivory-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.url} alt={m.altText ?? ''} className="h-full w-full object-cover" />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
