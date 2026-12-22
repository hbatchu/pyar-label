'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { cn } from '@/lib/utils';

export interface GalleryImage {
  id: string;
  url: string;
  alt: string;
}

/**
 * Product images. On phones they swipe left-to-right as a snap carousel with
 * dots; from lg up they lay out as a grid (first image full-width when the
 * count is odd), so there is no horizontal scrolling on desktop.
 */
export function ProductGallery({ images, title }: { images: GalleryImage[]; title: string }) {
  const [active, setActive] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);

  if (images.length === 0) return null;

  if (images.length === 1) {
    const only = images[0];
    return (
      <div className="relative aspect-[3/4] overflow-hidden bg-ivory-200">
        <Image src={only.url} alt={only.alt || title} fill priority sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover" />
      </div>
    );
  }

  const onScroll = () => {
    const el = trackRef.current;
    if (!el) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== active) setActive(Math.min(images.length - 1, Math.max(0, i)));
  };

  const goTo = (i: number) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
  };

  return (
    <div>
      <div
        ref={trackRef}
        onScroll={onScroll}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto scroll-smooth lg:grid lg:grid-cols-2 lg:gap-3 lg:overflow-visible"
      >
        {images.map((m, i) => (
          <div
            key={m.id}
            className={cn(
              'relative aspect-[3/4] min-w-full shrink-0 snap-center overflow-hidden bg-ivory-200 lg:min-w-0',
              i === 0 && images.length % 2 === 1 && 'lg:col-span-2',
            )}
          >
            <Image
              src={m.url}
              alt={m.alt || title}
              fill
              priority={i === 0}
              sizes="(min-width: 1024px) 55vw, 100vw"
              className="object-cover"
            />
          </div>
        ))}
      </div>

      {/* Dots — mobile/tablet only */}
      <div className="mt-4 flex items-center justify-center gap-2 lg:hidden">
        {images.map((m, i) => (
          <button
            key={m.id}
            type="button"
            aria-label={`Go to image ${i + 1}`}
            aria-current={i === active}
            onClick={() => goTo(i)}
            className={cn(
              'h-2.5 rounded-full transition-all',
              i === active ? 'w-6 bg-maroon-600' : 'w-2.5 bg-ivory-400',
            )}
          />
        ))}
      </div>
    </div>
  );
}
