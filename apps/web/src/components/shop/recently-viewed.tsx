'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { ProductCardData } from '@/lib/catalog';
import { formatInr, priceDisplay } from '@/lib/format';

const KEY = 'pyar_recently_viewed';
const MAX = 12;

function readIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const arr = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** Records a product id as most-recently-viewed. Drop into the product page. */
export function TrackRecentlyViewed({ productId }: { productId: string }) {
  useEffect(() => {
    if (!productId) return;
    try {
      const next = [productId, ...readIds().filter((id) => id !== productId)].slice(0, MAX);
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* ignore quota / privacy-mode errors */
    }
  }, [productId]);
  return null;
}

/** Horizontal strip of the visitor's recently-viewed products. Renders nothing when empty. */
export function RecentlyViewed({ excludeId, title = 'Recently viewed' }: { excludeId?: string; title?: string }) {
  const [cards, setCards] = useState<ProductCardData[] | null>(null);

  useEffect(() => {
    const ids = readIds().filter((id) => id !== excludeId);
    if (ids.length === 0) {
      setCards([]);
      return;
    }
    let cancelled = false;
    fetch(`/api/products/cards?ids=${encodeURIComponent(ids.join(','))}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data: ProductCardData[]) => {
        if (!cancelled) setCards(Array.isArray(data) ? data : []);
      })
      .catch(() => !cancelled && setCards([]));
    return () => {
      cancelled = true;
    };
  }, [excludeId]);

  if (!cards || cards.length === 0) return null;

  return (
    <section className="container pt-16">
      <h2 className="mb-6 font-display text-3xl text-maroon-600 md:text-4xl">{title}</h2>
      <div className="-mx-4 flex gap-5 overflow-x-auto px-4 pb-2 [scrollbar-width:thin]">
        {cards.map((p) => {
          const d = priceDisplay(p.price, p.compareAtPrice);
          const img = p.images[0];
          return (
            <Link key={p.id} href={`/product/${p.slug}`} className="group w-40 flex-shrink-0 sm:w-48">
              <div className="relative aspect-[3/4] overflow-hidden bg-ivory-200">
                {img && (
                  <Image
                    src={img.url}
                    alt={img.alt ?? p.title}
                    fill
                    sizes="(min-width:640px) 12rem, 10rem"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                )}
                {p.outOfStock && (
                  <span className="absolute bottom-0 left-0 bg-ink-900 px-2 py-0.5 text-xs text-ivory-100">Sold out</span>
                )}
              </div>
              <h3 className="mt-3 truncate text-base text-ink-900 group-hover:text-maroon-600">{p.title}</h3>
              <p className="mt-0.5 flex items-baseline gap-2">
                <span className="font-semibold text-maroon-600">{formatInr(d.price)}</span>
                <span className="text-xs text-ink-500 line-through">{formatInr(d.mrp)}</span>
              </p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
