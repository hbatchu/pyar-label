import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Play } from 'lucide-react';
import { Hero } from '@/components/shop/hero';
import { CollectionCarousel, type CarouselSlide } from '@/components/shop/collection-carousel';
import { TrustBar } from '@/components/shop/trust-bar';
import { ProductGrid } from '@/components/shop/product-card';
import { RecentlyViewed } from '@/components/shop/recently-viewed';
import { Testimonials } from '@/components/shop/testimonials';
import { isFlagEnabled } from '@/lib/flags';
import { cardInclude, toCards, type ProductCardData } from '@/lib/catalog';
import { prisma } from '@/lib/db';
import { buildMetadata } from '@/lib/seo';
import { YOUTUBE_URL } from '@/lib/brand';

export const metadata: Metadata = buildMetadata({ title: 'PYAR The Ethnic Label | Kurta Sets, Dresses & Anarkalis for Women' });

// Defaults used only when an admin has not added any home sections yet.
const DEFAULT_COLLECTIONS = [
  { title: 'Kurta Sets', href: '/collections/kurta-sets', image: '/images/products/turquoise-zari-1.jpg' },
  { title: 'Anarkalis', href: '/collections/anarkalis', image: '/images/products/rose-pink-1.jpg' },
  { title: 'Dresses', href: '/collections/dresses', image: '/images/products/gingham-frock-1.jpg' },
];

const DEFAULT_SLIDES: CarouselSlide[] = [
  {
    title: 'Dresses',
    subtitle: 'Easy, everyday elegance',
    cta: 'Shop Dresses',
    href: '/collections/dresses',
    image: '/images/products/gingham-frock-1.jpg',
  },
  {
    title: 'Kurta Sets',
    subtitle: 'Festive & handcrafted',
    cta: 'Shop Kurta Sets',
    href: '/collections/kurta-sets',
    image: '/images/products/turquoise-zari-1.jpg',
  },
  {
    title: 'Anarkalis',
    subtitle: 'Grace in every flare',
    cta: 'Shop Anarkalis',
    href: '/collections/anarkalis',
    image: '/images/products/rose-pink-1.jpg',
  },
];

export default async function HomePage() {
  const heroBanner = await prisma.banner.findFirst({ where: { placement: 'home_hero', active: true } });
  const [slideRows, categoryRows, testimonialRows] = await Promise.all([
    prisma.banner.findMany({ where: { placement: 'home_slide', active: true }, orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] }),
    prisma.banner.findMany({ where: { placement: 'home_category', active: true }, orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] }),
    prisma.testimonial.findMany({ where: { active: true }, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }], take: 12 }),
  ]);
  const slides: CarouselSlide[] = slideRows.length
    ? slideRows.map((b) => ({
        title: b.title ?? '',
        subtitle: b.subtitle ?? '',
        cta: b.cta ?? 'Shop now',
        href: b.linkUrl ?? '/collections/all',
        image: b.imageUrl,
      }))
    : DEFAULT_SLIDES;
  const collections = categoryRows.length
    ? categoryRows.map((b) => ({ title: b.title ?? '', href: b.linkUrl ?? '/collections/all', image: b.imageUrl }))
    : DEFAULT_COLLECTIONS;
  const rows = await prisma.product.findMany({ where: { status: 'ACTIVE' }, include: cardInclude, orderBy: { publishedAt: 'desc' } });
  const products = await toCards(rows);
  const videos = rows
    .filter((p, i) => p.youtubeId && rows.findIndex((o) => o.youtubeId === p.youtubeId) === i)
    .sort((a, b) => b.youtubeViews - a.youtubeViews)
    .slice(0, 4);
  const bestSellers = products.filter((p) => p.stats?.bestSeller).sort((a, b) => b.stats!.sold - a.stats!.sold);
  const trending = products.filter((p) => p.stats?.trending && !p.stats.bestSeller).slice(0, 4);
  const shown = new Set([...bestSellers, ...trending].map((p) => p.id));
  const newest = products.filter((p) => !shown.has(p.id)).slice(0, 8);
  const showRecentlyViewed = await isFlagEnabled('recently_viewed');

  return (
    <>
      <Hero
        banner={
          heroBanner
            ? {
                imageUrl: heroBanner.imageUrl,
                subtitle: heroBanner.subtitle,
                cta: heroBanner.cta,
                linkUrl: heroBanner.linkUrl,
                focalX: heroBanner.focalX,
                focalY: heroBanner.focalY,
                scale: heroBanner.scale,
              }
            : null
        }
      />

      <CollectionCarousel slides={slides} />

      <section className="container pt-14 text-center md:pt-20">
        <h2 className="font-display text-4xl text-maroon-600 md:text-5xl">Shop by Collection</h2>
        <div className="mt-10 flex flex-wrap items-start justify-center gap-6 md:gap-12">
          {collections.map((c, i) => (
            <Link key={i} href={c.href} className="group block w-28 sm:w-36 md:w-44">
              <div className="relative mx-auto aspect-square w-full overflow-hidden rounded-full border-2 border-gold-300 shadow-soft">
                <Image src={c.image} alt="" fill sizes="(min-width:768px) 11rem, 7rem" className="object-cover transition-transform duration-700 group-hover:scale-110" />
              </div>
              <p className="mt-4 font-display text-lg text-ink-900 group-hover:text-maroon-600 md:text-2xl">{c.title}</p>
            </Link>
          ))}
        </div>
      </section>

      <Shelf title="Best sellers" products={bestSellers} />
      <Shelf title="Trending now" note="The pieces our YouTube viewers watch most." products={trending} />

      <section className="mt-24 bg-maroon-600 py-16 text-ivory-100">
        <div className="container">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-4xl md:text-5xl">See it move</h2>
            <a href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer" className="text-lg underline underline-offset-4">Watch PYAR on YouTube</a>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
            {videos.map((v) => (
              <a key={v.id} href={`https://www.youtube.com/shorts/${v.youtubeId}`} target="_blank" rel="noopener noreferrer" className="group block">
                <div className="relative aspect-[3/4] overflow-hidden">
                  {v.media[0] && <Image src={(v.media[1] ?? v.media[0]).url} alt="" fill sizes="(min-width:768px) 25vw, 50vw" className="object-cover" />}
                  <span className="absolute bottom-3 left-3 flex h-12 w-12 items-center justify-center rounded-full bg-ivory-50 text-maroon-600"><Play className="ml-0.5 h-6 w-6 fill-current" /></span>
                </div>
                <p className="mt-3 text-lg group-hover:underline">{v.title}</p>
                <p className="text-ivory-300">{v.youtubeViews.toLocaleString('en-IN')} views</p>
              </a>
            ))}
          </div>
        </div>
      </section>

      <Shelf title="New arrivals" href="/collections/new-arrivals" products={newest} />

      {showRecentlyViewed && <RecentlyViewed />}

      <Testimonials
        items={testimonialRows.map((t) => ({
          id: t.id,
          authorName: t.authorName,
          location: t.location,
          quote: t.quote,
          rating: t.rating,
          imageUrl: t.imageUrl,
        }))}
      />

      <div className="mt-20">
        <TrustBar />
      </div>
    </>
  );
}

function Shelf({ title, note, href, products }: { title: string; note?: string; href?: string; products: ProductCardData[] }) {
  if (!products.length) return null;
  return (
    <section className="container pt-20">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-4xl text-maroon-600 md:text-5xl">{title}</h2>
          {note && <p className="mt-2 text-lg">{note}</p>}
        </div>
        {href && <Link href={href} className="text-lg text-maroon-600 underline underline-offset-4">View all</Link>}
      </div>
      <ProductGrid products={products} />
    </section>
  );
}
