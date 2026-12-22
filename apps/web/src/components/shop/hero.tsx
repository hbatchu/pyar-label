import Image from 'next/image';
import Link from 'next/link';
import { Sparkles, BadgeCheck, Truck, ShieldCheck } from 'lucide-react';

const USPS = [
  { icon: Sparkles, label: 'Trending Styles' },
  { icon: BadgeCheck, label: 'Premium Quality' },
  { icon: Truck, label: 'Free Shipping' },
  { icon: ShieldCheck, label: 'Secure Payment' },
];

export function Hero() {
  return (
    <section className="overflow-hidden bg-ivory-200">
      <div className="container grid items-center gap-8 pt-10 md:grid-cols-[1fr_1.05fr] md:gap-10 md:pt-16">
        <div className="pb-2 text-center md:pb-14 md:text-left">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-gold-500">Welcome to</p>
          <h1 className="mt-2 font-display text-6xl leading-[0.95] text-maroon-600 lg:text-8xl">Pyar</h1>
          <p className="mt-3 text-lg text-ink-800 lg:text-xl">
            Trending ethnic wear, delivered to your doorstep —{' '}
            <span className="whitespace-nowrap">from ₹1,000.</span>
          </p>

          <ul className="mx-auto mt-6 flex max-w-md flex-wrap justify-center gap-x-5 gap-y-3 md:mx-0 md:justify-start">
            {USPS.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-2 text-sm font-medium text-ink-800">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-maroon-600/10 text-maroon-600">
                  <Icon className="h-5 w-5" strokeWidth={1.75} />
                </span>
                {label}
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center md:justify-start">
            <Link
              href="/collections/all"
              className="inline-flex min-h-[52px] items-center justify-center gap-2 bg-maroon-600 px-8 text-base font-medium uppercase tracking-wide text-ivory-100 transition-colors hover:bg-maroon-700"
            >
              Shop now →
            </Link>
            <Link
              href="/collections/new-arrivals"
              className="inline-flex min-h-[52px] items-center justify-center border border-maroon-600 px-8 text-base font-medium text-maroon-600 transition-colors hover:bg-maroon-600 hover:text-ivory-100"
            >
              New arrivals
            </Link>
          </div>
        </div>

        {/* Two images, side by side */}
        <div className="grid grid-cols-2 items-end gap-3 md:gap-5">
          <Link href="/product/fuchsia-bloom-kurta-set" className="arch relative block aspect-[3/4.4] overflow-hidden border-[6px] border-b-0 border-gold-300">
            <Image src="/images/products/fuchsia-bloom-1.jpg" alt="Fuchsia Bloom kurta set" fill priority sizes="(min-width:768px) 28vw, 48vw" className="object-cover" />
          </Link>
          <Link href="/product/cobalt-peacock-kurta-set" className="arch relative block aspect-[3/4.4] overflow-hidden border-[6px] border-b-0 border-gold-300">
            <Image src="/images/products/cobalt-peacock-1.jpg" alt="Cobalt Peacock kurta set" fill priority sizes="(min-width:768px) 28vw, 48vw" className="object-cover object-top" />
          </Link>
        </div>
      </div>
    </section>
  );
}
