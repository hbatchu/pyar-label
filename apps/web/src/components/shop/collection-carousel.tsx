'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface CarouselSlide {
  title: string;
  subtitle: string;
  cta: string;
  href: string;
  image: string;
}

const AUTOPLAY_MS = 5000;

/** Full-width slide carousel — one category per slide (Dresses, Kurta Sets, …). */
export function CollectionCarousel({ slides }: { slides: CarouselSlide[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  const count = slides.length;

  const go = useCallback((n: number) => setIndex((i) => (n + count) % count), [count]);
  const next = useCallback(() => go(index + 1), [go, index]);
  const prev = useCallback(() => go(index - 1), [go, index]);

  useEffect(() => {
    if (paused || count <= 1) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), AUTOPLAY_MS);
    return () => clearInterval(id);
  }, [paused, count]);

  if (count === 0) return null;

  return (
    <section className="container pt-14 md:pt-20">
      <div
        className="relative overflow-hidden rounded-2xl border border-gold-300 shadow-soft"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={(e) => {
          touchX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touchX.current == null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (dx > 40) prev();
          else if (dx < -40) next();
          touchX.current = null;
        }}
        aria-roledescription="carousel"
      >
        {/* Track */}
        <div
          className="flex transition-transform duration-700 ease-out"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {slides.map((s, i) => (
            <div
              key={s.href}
              className="w-full flex-shrink-0"
              aria-hidden={i !== index}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}`}
            >
              <div className="grid grid-cols-1 items-stretch sm:grid-cols-2">
                {/* Image pane — portrait frame so the source is scaled DOWN (crisp). */}
                <div className="relative h-72 sm:h-[460px]">
                  <Image
                    src={s.image}
                    alt={s.title}
                    fill
                    priority={i === 0}
                    quality={90}
                    sizes="(min-width:640px) 50vw, 100vw"
                    className="object-cover object-top"
                  />
                </div>
                {/* Text pane */}
                <div className="flex flex-col justify-center gap-2 bg-maroon-600 p-7 text-ivory-50 sm:gap-3 sm:p-12">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-gold-300 sm:text-xs sm:tracking-[0.3em]">
                    {s.subtitle}
                  </p>
                  <h2 className="font-display text-3xl leading-tight sm:text-5xl md:text-6xl">{s.title}</h2>
                  <Link
                    href={s.href}
                    className="mt-3 inline-flex w-fit min-h-[44px] items-center justify-center bg-ivory-50 px-6 text-sm font-medium uppercase tracking-wide text-maroon-600 transition-colors hover:bg-gold-300 sm:px-8"
                  >
                    {s.cta} →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Arrows */}
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Previous slide"
              className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-ivory-50/85 text-maroon-600 shadow-soft backdrop-blur transition-colors hover:bg-ivory-50 sm:left-4 sm:h-12 sm:w-12"
            >
              <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next slide"
              className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-ivory-50/85 text-maroon-600 shadow-soft backdrop-blur transition-colors hover:bg-ivory-50 sm:right-4 sm:h-12 sm:w-12"
            >
              <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" />
            </button>

            {/* Dots */}
            <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2 rounded-full bg-ink-900/30 px-3 py-1.5 backdrop-blur">
              {slides.map((s, i) => (
                <button
                  key={s.href}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Go to ${s.title}`}
                  aria-current={i === index}
                  className={`h-2 rounded-full transition-all ${
                    i === index ? 'w-6 bg-ivory-50' : 'w-2 bg-ivory-50/60 hover:bg-ivory-50/90'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
