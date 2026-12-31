import Image from 'next/image';
import { Star, Quote } from 'lucide-react';
import { Reveal, Stagger, StaggerItem } from '@/components/motion/reveal';
import { SpotlightCard } from '@/components/motion/spotlight-card';

export interface TestimonialItem {
  id: string;
  authorName: string;
  location: string | null;
  quote: string;
  rating: number | null;
  imageUrl: string | null;
}

/** Customer testimonials shown near the bottom of the home page. */
export function Testimonials({ items }: { items: TestimonialItem[] }) {
  if (!items.length) return null;
  return (
    <section className="container pt-20 text-center">
      <Reveal>
        <h2 className="font-display text-4xl text-maroon-600 md:text-5xl">Loved by our customers</h2>
        <div className="pyar-divider !mb-0 !mt-4" aria-hidden>✦</div>
      </Reveal>
      <Stagger className="mt-10 grid gap-6 text-left sm:grid-cols-2 lg:grid-cols-3">
        {items.map((t) => (
          <StaggerItem key={t.id} className="h-full">
          <SpotlightCard className="flex h-full flex-col rounded-lg border border-ivory-300 bg-ivory-50 p-6 shadow-soft">
            <Quote className="h-7 w-7 flex-shrink-0 text-gold-400" aria-hidden />
            {t.rating ? (
              <div className="mt-3 flex gap-0.5" aria-label={`${t.rating} out of 5 stars`}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-4 w-4 ${i < t.rating! ? 'fill-gold-400 text-gold-400' : 'text-ivory-400'}`}
                  />
                ))}
              </div>
            ) : null}
            <p className="mt-3 flex-1 text-ink-800">{t.quote}</p>
            <div className="mt-5 flex items-center gap-3">
              {t.imageUrl && (
                <div className="relative h-11 w-11 flex-shrink-0 overflow-hidden rounded-full border border-gold-300">
                  <Image src={t.imageUrl} alt="" fill sizes="44px" className="object-cover" />
                </div>
              )}
              <div>
                <p className="font-display text-lg text-ink-900">{t.authorName}</p>
                {t.location && <p className="text-sm text-ink-500">{t.location}</p>}
              </div>
            </div>
          </SpotlightCard>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}
