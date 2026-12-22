import Image from 'next/image';
import Link from 'next/link';

export function Hero() {
  return (
    <section className="overflow-hidden bg-ivory-200">
      <div className="container grid items-center gap-10 pt-10 md:grid-cols-[1fr_1.1fr] md:pt-16">
        <div className="pb-2 text-center md:pb-16 md:text-left">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-gold-500">Welcome to</p>
          <h1 className="mt-2 text-balance font-display text-6xl leading-[1.02] text-maroon-600 lg:text-8xl">
            Pyar
          </h1>
          <p className="mt-3 font-display text-2xl italic text-ink-800 lg:text-3xl">
            Dressed in colour, made with love
          </p>
          <p className="mx-auto mt-5 max-w-md text-lg text-ink-800 md:mx-0">
            Kurta sets, dresses and anarkalis for women. From ₹1,000, with free shipping across India.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center md:justify-start">
            <Link
              href="/collections/kurta-sets"
              className="inline-flex min-h-[52px] items-center justify-center bg-maroon-600 px-8 text-base font-medium text-ivory-100 transition-colors hover:bg-maroon-700"
            >
              Shop kurta sets
            </Link>
            <Link
              href="/collections/new-arrivals"
              className="inline-flex min-h-[52px] items-center justify-center border border-maroon-600 px-8 text-base font-medium text-maroon-600 transition-colors hover:bg-maroon-600 hover:text-ivory-100"
            >
              New arrivals
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-[1.25fr_1fr] items-end gap-4 md:gap-6">
          <Link href="/product/fuchsia-bloom-kurta-set" className="arch relative block aspect-[3/4.4] overflow-hidden border-[6px] border-b-0 border-gold-300">
            <Image src="/images/products/fuchsia-bloom-1.jpg" alt="Fuchsia Bloom kurta set" fill priority sizes="(min-width:768px) 32vw, 55vw" className="object-cover" />
          </Link>
          <Link href="/product/cobalt-peacock-kurta-set" className="arch relative block aspect-[3/4.4] overflow-hidden border-[6px] border-b-0 border-gold-300">
            <Image src="/images/products/cobalt-peacock-1.jpg" alt="Cobalt Peacock kurta set" fill priority sizes="(min-width:768px) 26vw, 45vw" className="object-cover object-top" />
          </Link>
        </div>
      </div>
    </section>
  );
}
