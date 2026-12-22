import Link from 'next/link';
import Image from 'next/image';
import type { ProductCardData } from '@/lib/catalog';
import { formatInr } from '@/lib/format';
import { cn } from '@/lib/utils';
import { WishlistButton } from './wishlist-button';
import { Badges, Stars } from './social-proof';

const IMAGE_SIZES = '(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw';

export function ProductCard({ product, priority = false }: { product: ProductCardData; priority?: boolean }) {
  const [primary, hover] = product.images;
  const { stats } = product;

  return (
    <article className="group relative">
      <Link href={`/product/${product.slug}`} className="block">
        <div className="relative aspect-[3/4] overflow-hidden bg-ivory-200">
          {primary && (
            <Image src={primary.url} alt={primary.alt ?? product.title} fill sizes={IMAGE_SIZES} priority={priority}
              className={cn('object-cover transition-opacity duration-500', hover && 'group-hover:opacity-0')} />
          )}
          {hover && (
            <Image src={hover.url} alt="" fill sizes={IMAGE_SIZES} className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
          )}
          <div className="absolute bottom-0 left-0 flex flex-col items-start">
            <Badges stats={stats} />
            {product.outOfStock && <span className="bg-ink-900 px-2.5 py-1 text-sm text-ivory-100">Sold out</span>}
          </div>
        </div>
        <h3 className="mt-4 text-lg leading-snug text-ink-900 group-hover:text-maroon-600">{product.title}</h3>
        {product.subtitle && <p className="text-base text-ink-700">{product.subtitle}</p>}
        <p className="mt-1.5 text-lg font-medium text-maroon-600">{formatInr(product.price)}</p>
        {stats && stats.rating !== null && (
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-ink-700">
            <span className="inline-flex items-center gap-1.5"><Stars rating={stats.rating} />{stats.rating.toFixed(1)} ({stats.reviewCount})</span>
          </p>
        )}
      </Link>
      <WishlistButton productId={product.id} title={product.title} className="absolute right-3 top-3" />
    </article>
  );
}

export function ProductGrid({ products, priorityCount = 0 }: { products: ProductCardData[]; priorityCount?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
      {products.map((p, i) => <ProductCard key={p.id} product={p} priority={i < priorityCount} />)}
    </div>
  );
}
