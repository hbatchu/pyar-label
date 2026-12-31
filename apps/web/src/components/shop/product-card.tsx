import Link from 'next/link';
import Image from 'next/image';
import type { ProductCardData } from '@/lib/catalog';
import { formatInr, priceDisplay } from '@/lib/format';
import { cn } from '@/lib/utils';
import { WishlistButton } from './wishlist-button';
import { Badges, Stars } from './social-proof';
import { Reveal } from '@/components/motion/reveal';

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
              className={cn('object-cover transition-[opacity,transform] duration-700 group-hover:scale-[1.04]', hover && 'group-hover:opacity-0')} />
          )}
          {hover && (
            <Image src={hover.url} alt="" fill sizes={IMAGE_SIZES} className="object-cover opacity-0 transition-[opacity,transform] duration-700 group-hover:scale-[1.04] group-hover:opacity-100" />
          )}
          <div className="absolute left-0 top-0 flex flex-col items-start gap-1">
            {product.isNew && (
              <span className="bg-sage-500 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-ivory-50">New</span>
            )}
            {priceDisplay(product.price, product.compareAtPrice).save > 0 && (
              <span className="bg-maroon-600 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-ivory-50">Sale</span>
            )}
          </div>
          <div className="absolute bottom-0 left-0 flex flex-col items-start">
            <Badges stats={stats} />
            {product.outOfStock && <span className="bg-ink-900 px-2.5 py-1 text-sm text-ivory-100">Sold out</span>}
          </div>
        </div>
        <h3 className="mt-4 text-lg leading-snug text-ink-900 group-hover:text-maroon-600">{product.title}</h3>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-base text-ink-700">
          {product.subtitle && <span>{product.subtitle}</span>}
          {product.code && <span className="text-ink-500">· {product.code}</span>}
        </div>
        {(() => {
          const d = priceDisplay(product.price, product.compareAtPrice);
          return (
            <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
              <span className="text-lg font-semibold text-maroon-600">{formatInr(d.price)}</span>
              <span className="text-sm text-ink-500 line-through">{formatInr(d.mrp)}</span>
              <span className="text-xs font-semibold text-sage-500">{d.percent}% off</span>
            </p>
          );
        })()}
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
      {products.map((p, i) =>
        // Above-the-fold cards render immediately so they never delay the first paint.
        i < priorityCount ? (
          <ProductCard key={p.id} product={p} priority />
        ) : (
          <Reveal key={p.id} delay={(i % 4) * 0.07} y={20}>
            <ProductCard product={p} />
          </Reveal>
        ),
      )}
    </div>
  );
}
