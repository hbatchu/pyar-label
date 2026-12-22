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
      <div className="container pt-8 md:pt-14">
        {/* Text and image sit side by side on every screen size */}
        <div className="grid grid-cols-2 items-center gap-4 md:gap-10">
          <div className="text-left">
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-gold-500 sm:text-sm sm:tracking-[0.3em]">
              Welcome to
            </p>
            <h1 className="font-display text-4xl leading-[0.95] text-maroon-600 sm:text-6xl lg:text-8xl">PYAR</h1>
            <p className="mt-2 font-display text-base italic text-maroon-500 sm:mt-3 sm:text-2xl lg:text-3xl">
              A Little PYAR in Every Outfit
            </p>
            <p className="mt-3 hidden text-lg text-ink-800 sm:block">
              Trending ethnic wear, delivered to your doorstep.
            </p>
            <div className="mt-5 flex flex-col gap-2 sm:mt-8 sm:flex-row">
              <Link
                href="/collections/all"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 bg-maroon-600 px-6 text-sm font-medium uppercase tracking-wide text-ivory-100 transition-colors hover:bg-maroon-700 sm:px-8 sm:text-base"
              >
                Shop now →
              </Link>
              <Link
                href="/collections/new-arrivals"
                className="hidden min-h-[48px] items-center justify-center border border-maroon-600 px-8 text-base font-medium text-maroon-600 transition-colors hover:bg-maroon-600 hover:text-ivory-100 sm:inline-flex"
              >
                New arrivals
              </Link>
            </div>
          </div>

          <div className="arch relative aspect-[4/5] overflow-hidden border-[5px] border-b-0 border-gold-300 shadow-soft sm:border-[6px]">
            <Image
              src="/images/hero-welcome.jpg"
              alt="Two women in PYAR ethnic wear"
              fill
              priority
              sizes="(min-width:768px) 48vw, 50vw"
              className="object-cover object-[50%_28%]"
            />
          </div>
        </div>

        {/* USP strip */}
        <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-3 pb-10 sm:flex sm:flex-wrap sm:justify-center sm:gap-x-8 md:pb-14">
          {USPS.map(({ icon: Icon, label }) => (
            <li key={label} className="flex items-center gap-2 text-xs font-medium text-ink-800 sm:text-sm">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-maroon-600/10 text-maroon-600 sm:h-9 sm:w-9">
                <Icon className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={1.75} />
              </span>
              {label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
