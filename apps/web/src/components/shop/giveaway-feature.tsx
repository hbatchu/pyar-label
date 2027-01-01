import Image from 'next/image';
import Link from 'next/link';
import { Camera, Gift, Instagram, Trophy } from 'lucide-react';
import { Reveal } from '@/components/motion/reveal';
import { ShinyText } from '@/components/motion/shiny-text';
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from '@/lib/brand';
import { CONSOLATION_AMOUNT, GIVEAWAY_HASHTAG, closingDateLabel, monthLabel, monthRange } from '@/lib/giveaway';

export interface GiveawayFeatureProps {
  month: string;
  prize: string;
  photos: { id: string; url: string; name: string }[];
}

/** Home-page spotlight for this month's #WearPyar contest. */
export function GiveawayFeature({ month, prize, photos }: GiveawayFeatureProps) {
  const daysLeft = Math.max(1, Math.ceil((monthRange(month).end.getTime() - Date.now()) / 86_400_000));
  const shown = photos.slice(0, 3);

  return (
    <section className="container pt-14 md:pt-20" aria-labelledby="wearpyar-heading">
      <Reveal>
        <div className="relative overflow-hidden rounded-2xl bg-maroon-700 text-ivory-100 shadow-soft">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-25 [background:radial-gradient(circle_at_12%_20%,#C9A449_0,transparent_38%),radial-gradient(circle_at_88%_85%,#C9A449_0,transparent_35%)]"
          />
          <div className="relative grid items-center gap-10 px-6 py-10 md:grid-cols-[1.15fr_1fr] md:px-12 md:py-14">
            <div className="text-center md:text-left">
              <p className="inline-flex items-center gap-2 rounded-full border border-gold-300/60 px-3 py-1 text-xs font-semibold uppercase tracking-[0.25em] text-gold-300">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold-300 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-gold-300" />
                </span>
                Live now · {monthLabel(month)}
              </p>
              <h2 id="wearpyar-heading" className="mt-4 font-display text-5xl md:text-6xl">
                <ShinyText>{GIVEAWAY_HASHTAG}</ShinyText>
              </h2>
              <p className="mt-2 text-lg text-ivory-200">Our monthly photo contest. Show us your PYAR look and win:</p>
              <p className="mt-3 font-display text-2xl text-ivory-100 md:text-3xl">{prize}</p>

              <ul className="mx-auto mt-6 grid max-w-md gap-2 text-left text-ivory-200 md:mx-0">
                <li className="flex items-center gap-3"><Instagram className="h-5 w-5 flex-shrink-0 text-gold-300" strokeWidth={1.5} /> Follow @{INSTAGRAM_HANDLE} on Instagram</li>
                <li className="flex items-center gap-3"><Camera className="h-5 w-5 flex-shrink-0 text-gold-300" strokeWidth={1.5} /> Sign in &amp; upload a photo in your PYAR look</li>
                <li className="flex items-center gap-3"><Gift className="h-5 w-5 flex-shrink-0 text-gold-300" strokeWidth={1.5} /> Everyone who enters gets ₹{CONSOLATION_AMOUNT} off</li>
              </ul>

              <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row md:items-start">
                <Link
                  href="/giveaway#enter"
                  className="inline-block w-full bg-gold-400 px-10 py-4 text-center text-sm font-semibold uppercase tracking-widest text-maroon-800 shadow-lg transition-colors hover:bg-gold-300 sm:w-auto"
                >
                  Enter now
                </Link>
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 border border-ivory-100/60 px-6 py-4 text-sm font-semibold uppercase tracking-widest text-ivory-100 transition-colors hover:bg-ivory-100 hover:text-maroon-700 sm:w-auto"
                >
                  <Instagram className="h-4 w-4" /> Follow us
                </a>
              </div>
              <p className="mt-4 text-sm text-ivory-200">
                Closes {closingDateLabel(month)} · {daysLeft} {daysLeft === 1 ? 'day' : 'days'} left
              </p>
            </div>

            {shown.length > 0 ? (
              <Link href="/giveaway" className="group mx-auto grid w-full max-w-md grid-cols-3 gap-3" aria-label="See this month's entries">
                {shown.map((p, i) => (
                  <div
                    key={p.id}
                    className={`relative aspect-[3/4] overflow-hidden rounded-lg border-2 border-gold-300/70 bg-maroon-800 shadow-lg transition-transform duration-500 group-hover:-translate-y-1 ${i === 1 ? 'translate-y-6' : ''}`}
                  >
                    <Image src={p.url} alt={`${p.name}'s PYAR look`} fill sizes="(min-width:768px) 12rem, 30vw" className="object-cover" />
                  </div>
                ))}
              </Link>
            ) : (
              <div className="mx-auto flex aspect-square w-full max-w-xs flex-col items-center justify-center rounded-full border-2 border-dashed border-gold-300/60 text-center">
                <Trophy className="h-16 w-16 text-gold-300" strokeWidth={1.25} />
                <p className="mt-4 font-display text-2xl">Your look here</p>
                <p className="mt-1 px-8 text-sm text-ivory-200">Be among the first entries this month</p>
              </div>
            )}
          </div>
        </div>
      </Reveal>
    </section>
  );
}
