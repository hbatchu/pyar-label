import Link from 'next/link';
import { createProduct } from '../../actions';
import { Button } from '@/components/ui/button';
import { DRESS_TYPES } from '@/lib/brand';
import { ProductImageUploader } from '@/components/admin/product-image-uploader';
import { SizeStockEditor } from '@/components/admin/size-stock-editor';
import { prisma } from '@/lib/db';
import { suggestDescription, suggestDressType, suggestPrice, suggestTitle } from '@/lib/instagram';

export const dynamic = 'force-dynamic';

const field =
  'mt-1 block w-full border border-ivory-400 bg-white px-3 py-2 text-sm focus:border-maroon-600 focus:outline-none';
const labelCls = 'block text-sm font-medium text-ink-800';

export default async function NewProductPage({ searchParams }: { searchParams: { ig?: string } }) {
  // Pre-fill from an Instagram post copied on /admin/instagram.
  const ig =
    searchParams.ig && /^\d+$/.test(searchParams.ig)
      ? await prisma.instagramImport.findUnique({ where: { mediaId: searchParams.ig } })
      : null;
  const caption = ig?.caption ?? '';
  const prefill = ig
    ? {
        title: suggestTitle(caption),
        description: suggestDescription(caption),
        price: suggestPrice(caption),
        dressType: suggestDressType(caption),
      }
    : null;

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl text-maroon-600">Add product</h1>
        <Link href="/admin/products" className="text-sm text-maroon-600 hover:underline">
          ← Back to products
        </Link>
      </div>

      {ig && (
        <div className="mt-6 border border-gold-300 bg-gold-50 px-4 py-3 text-sm text-ink-800">
          Filled in from your{' '}
          {ig.permalink ? (
            <a href={ig.permalink} target="_blank" rel="noopener noreferrer" className="font-medium text-maroon-600 underline">Instagram post</a>
          ) : (
            'Instagram post'
          )}{' '}
          — {ig.imageUrls.length} photo{ig.imageUrls.length === 1 ? '' : 's'} copied. Check the title, description and price, and add
          the dress code, sizes and stock.
        </div>
      )}

      <form action={createProduct} className="mt-8 space-y-6">
        {ig && <input type="hidden" name="instagramMediaId" value={ig.mediaId} />}
        <div className="grid gap-5 sm:grid-cols-2">
          <label className={`${labelCls} sm:col-span-2`}>
            Title *
            <input name="title" required maxLength={160} placeholder="Fuchsia Bloom Kurta Set" defaultValue={prefill?.title} className={field} />
          </label>

          <label className={labelCls}>
            Dress code *
            <select name="dressType" required defaultValue={prefill?.dressType ?? ''} className={field}>
              <option value="" disabled>
                Choose a type…
              </option>
              {DRESS_TYPES.map((d) => (
                <option key={d.handle} value={d.handle}>
                  {d.label}
                </option>
              ))}
            </select>
            <span className="mt-1 block text-xs text-ink-500">Decides which collection it appears in.</span>
          </label>

          <label className={labelCls}>
            Subtitle
            <input name="subtitle" maxLength={160} placeholder="Mul chanderi, three-piece" className={field} />
          </label>

          <label className={`${labelCls} sm:col-span-2`}>
            Description *
            <textarea name="description" required rows={ig ? 8 : 4} minLength={5} defaultValue={prefill?.description} className={field} />
          </label>

          <label className={labelCls}>
            Price (₹) *
            <input name="price" type="number" min="1" step="1" required placeholder="1199" defaultValue={prefill?.price} className={field} />
          </label>

          <label className={labelCls}>
            Compare-at price (₹)
            <input name="compareAtPrice" type="number" min="0" step="1" placeholder="Optional — shows as a strike-through" className={field} />
          </label>

          <label className={labelCls}>
            Colour
            <input name="color" maxLength={60} placeholder="Fuchsia pink" className={field} />
          </label>

          <label className={labelCls}>
            Fabric
            <input name="fabric" maxLength={120} placeholder="Mul chanderi" className={field} />
          </label>

          <label className={labelCls}>
            Work / embellishment
            <input name="workType" maxLength={120} placeholder="Embroidered yoke and cuffs" className={field} />
          </label>

          <div className="sm:col-span-2">
            <span className={labelCls}>Sizes &amp; stock *</span>
            <div className="mt-2">
              <SizeStockEditor />
            </div>
          </div>

          <div className="sm:col-span-2">
            <span className={labelCls}>Images</span>
            <div className="mt-1">
              <ProductImageUploader name="images" initialUrls={ig?.imageUrls} />
            </div>
            <span className="mt-1 block text-xs text-ink-500">Upload photos (or paste URLs). The first image is the main one.</span>
          </div>

          <label className={labelCls}>
            Status *
            <select name="status" defaultValue="DRAFT" className={field}>
              <option value="DRAFT">Draft (hidden)</option>
              <option value="ACTIVE">Live</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </label>

          <label className="mt-7 flex items-center gap-2 text-sm text-ink-800">
            <input name="featured" type="checkbox" className="h-4 w-4" />
            Feature on the homepage
          </label>
        </div>

        <div className="flex gap-3 border-t border-ivory-300 pt-6">
          <Button type="submit" variant="primary">Create product</Button>
          <Link href="/admin/products">
            <Button type="button" variant="ghost">Cancel</Button>
          </Link>
        </div>
      </form>
    </div>
  );
}
