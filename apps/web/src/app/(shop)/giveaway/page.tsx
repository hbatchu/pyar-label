import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Camera, Gift, Instagram, Trophy } from 'lucide-react';
import { prisma } from '@/lib/db';
import { buildMetadata } from '@/lib/seo';
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from '@/lib/brand';
import { GiveawayForm } from '@/components/shop/giveaway-form';
import { Reveal, Stagger, StaggerItem } from '@/components/motion/reveal';
import { SplitText } from '@/components/motion/split-text';
import {
  CONSOLATION_AMOUNT,
  GIVEAWAY_HASHTAG,
  closingDateLabel,
  ensureGiveaway,
  monthKey,
  monthLabel,
  monthRange,
} from '@/lib/giveaway';

// Cached at the CDN; staff actions and new months refresh it.
export const revalidate = 300;

export const metadata: Metadata = buildMetadata({
  title: `${GIVEAWAY_HASHTAG} Photo Contest | PYAR The Ethnic Label`,
  description: `Share a photo of your PYAR look and win. A new ${GIVEAWAY_HASHTAG} contest every month — everyone who enters gets ₹${CONSOLATION_AMOUNT} off.`,
  path: '/giveaway',
});

export default async function GiveawayPage() {
  const key = monthKey();
  const giveaway = await ensureGiveaway(key);
  const [gallery, winners] = await Promise.all([
    prisma.giveawayEntry.findMany({
      where: { giveawayId: giveaway.id, approved: true },
      orderBy: { createdAt: 'desc' },
      take: 48,
      select: { id: true, name: true, instagram: true, caption: true, photoUrl: true },
    }),
    prisma.giveawayEntry.findMany({
      where: { winner: true, giveaway: { announcedAt: { not: null } } },
      orderBy: { giveaway: { month: 'desc' } },
      take: 12,
      select: { id: true, name: true, instagram: true, photoUrl: true, giveaway: { select: { month: true, prize: true } } },
    }),
  ]);

  const month = monthLabel(key);
  const closing = closingDateLabel(key);
  const daysLeft = Math.max(1, Math.ceil((monthRange(key).end.getTime() - Date.now()) / 86_400_000));

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-maroon-700 text-ivory-100">
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-20 [background:radial-gradient(circle_at_20%_20%,#C9A449_0,transparent_40%),radial-gradient(circle_at_80%_70%,#C9A449_0,transparent_35%)]" />
        <div className="container relative py-16 text-center md:py-24">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-gold-300">{month} photo contest</p>
          <h1 className="mt-4 font-display text-5xl md:text-7xl" style={{ perspective: 600 }}>
            <SplitText text={GIVEAWAY_HASHTAG} />
          </h1>
          <Reveal delay={0.3}>
            <p className="mx-auto mt-5 max-w-2xl text-lg text-ivory-200 md:text-xl">{giveaway.description}</p>
            <div className="mx-auto mt-8 inline-flex flex-col items-center gap-1 rounded-lg border border-gold-300/60 bg-maroon-800/60 px-8 py-5">
              <span className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-300">This month&rsquo;s prize</span>
              <span className="font-display text-2xl md:text-3xl">{giveaway.prize}</span>
            </div>
            <p className="mt-6 text-ivory-200">
              Entries close <strong className="text-ivory-100">{closing}</strong>
              <span className="mx-2 text-gold-300">·</span>
              {daysLeft} {daysLeft === 1 ? 'day' : 'days'} left
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <a
                href="#enter"
                className="inline-block bg-gold-400 px-10 py-4 text-sm font-semibold uppercase tracking-widest text-maroon-800 shadow-lg transition-colors hover:bg-gold-300"
              >
                Enter now
              </a>
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 border border-ivory-100/60 px-6 py-4 text-sm font-semibold uppercase tracking-widest text-ivory-100 transition-colors hover:bg-ivory-100 hover:text-maroon-700"
              >
                <Instagram className="h-4 w-4" /> @{INSTAGRAM_HANDLE}
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      {/* How it works */}
      <section className="container py-14 md:py-20">
        <Reveal className="text-center">
          <h2 className="font-display text-4xl text-maroon-600 md:text-5xl">How to enter</h2>
          <div className="pyar-divider !mb-0 !mt-4" aria-hidden>✦</div>
        </Reveal>
        <Stagger className="mx-auto mt-10 grid max-w-5xl gap-6 md:grid-cols-3">
          {[
            { icon: Instagram, title: 'Follow us', text: `Follow @${INSTAGRAM_HANDLE} on Instagram — it’s required to enter.` },
            { icon: Camera, title: 'Sign in & upload', text: `Sign in to your PYAR account and upload a photo in your PYAR look. Posting it too? Tag us and add ${GIVEAWAY_HASHTAG}.` },
            { icon: Trophy, title: 'Win', text: 'Our team picks the most stylish, creative look of the month.' },
          ].map((s, i) => (
            <StaggerItem key={s.title} className="rounded-lg border border-ivory-300 bg-ivory-50 p-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-gold-300 bg-white text-maroon-600">
                <s.icon className="h-6 w-6" strokeWidth={1.5} />
              </div>
              <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-gold-500">Step {i + 1}</p>
              <h3 className="mt-1 font-display text-2xl text-ink-900">{s.title}</h3>
              <p className="mt-2 text-ink-700">{s.text}</p>
            </StaggerItem>
          ))}
        </Stagger>
        <Reveal className="mx-auto mt-8 flex max-w-3xl items-center justify-center gap-3 rounded-lg bg-gold-200/40 px-6 py-4 text-center text-ink-800">
          <Gift className="h-6 w-6 flex-shrink-0 text-maroon-600" strokeWidth={1.5} />
          <p>
            <strong>Everyone wins something:</strong> every entrant gets <strong>₹{CONSOLATION_AMOUNT} off</strong> their next
            order when the results are announced.
          </p>
        </Reveal>
      </section>

      {/* Entry form */}
      <section id="enter" className="scroll-mt-32 bg-ivory-200/50 py-14 md:py-20">
        <div className="container max-w-2xl">
          <Reveal className="mb-8 text-center">
            <h2 className="font-display text-4xl text-maroon-600">Enter the {month} contest</h2>
            <p className="mt-2 text-ink-700">Sign in to enter · one entry per account each month · no purchase needed.</p>
          </Reveal>
          <GiveawayForm monthLabel={month} closing={closing} />
        </div>
      </section>

      {/* Gallery */}
      {gallery.length > 0 && (
        <section className="container py-14 md:py-20">
          <Reveal className="text-center">
            <h2 className="font-display text-4xl text-maroon-600 md:text-5xl">This month&rsquo;s looks</h2>
            <div className="pyar-divider !mb-0 !mt-4" aria-hidden>✦</div>
          </Reveal>
          <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {gallery.map((e, i) => (
              <Reveal key={e.id} delay={(i % 4) * 0.06} y={16}>
                <figure className="group overflow-hidden rounded-lg border border-ivory-300 bg-ivory-50">
                  <div className="relative aspect-[3/4] overflow-hidden bg-ivory-200">
                    <Image src={e.photoUrl} alt={`${e.name}'s PYAR look`} fill sizes="(min-width:1024px) 25vw, (min-width:768px) 33vw, 50vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                  </div>
                  <figcaption className="p-3 text-sm">
                    <span className="font-medium text-ink-900">{e.name.split(/\s+/)[0]}</span>
                    {e.instagram && <span className="text-ink-700"> · @{e.instagram}</span>}
                    {e.caption && <p className="mt-1 line-clamp-2 text-ink-700">{e.caption}</p>}
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Past winners */}
      {winners.length > 0 && (
        <section className="border-t border-ivory-300 bg-ivory-50 py-14 md:py-20">
          <div className="container">
            <Reveal className="text-center">
              <h2 className="font-display text-4xl text-maroon-600 md:text-5xl">Hall of fame</h2>
              <p className="mt-2 text-ink-700">Our {GIVEAWAY_HASHTAG} winners</p>
            </Reveal>
            <div className="mt-10 grid grid-cols-2 gap-5 md:grid-cols-4">
              {winners.map((w) => (
                <figure key={w.id} className="overflow-hidden rounded-lg border-2 border-gold-300 bg-white shadow-soft">
                  <div className="relative aspect-[3/4] bg-ivory-200">
                    <Image src={w.photoUrl} alt={`${w.name}, ${monthLabel(w.giveaway.month)} winner`} fill sizes="(min-width:768px) 25vw, 50vw" className="object-cover" />
                    <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-maroon-600 px-2.5 py-1 text-xs font-semibold text-ivory-100">
                      <Trophy className="h-3 w-3" /> {monthLabel(w.giveaway.month)}
                    </span>
                  </div>
                  <figcaption className="p-3 text-sm">
                    <span className="font-medium text-ink-900">{w.name.split(/\s+/)[0]}</span>
                    {w.instagram && <span className="text-ink-700"> · @{w.instagram}</span>}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Rules */}
      <section id="rules" className="container scroll-mt-32 py-14 md:py-20">
        <div className="mx-auto max-w-3xl">
          <h2 className="font-display text-3xl text-maroon-600">Contest rules</h2>
          <ol className="mt-5 list-decimal space-y-2 pl-5 text-ink-800">
            <li>The {GIVEAWAY_HASHTAG} contest runs every calendar month (India time). Each month is a separate contest; entries close at 11:59 pm on the last day of the month.</li>
            <li>Open to residents of India aged 18 or over with a PYAR account. You must be signed in to enter, and may enter once per account (and per email address) each month. No purchase is necessary.</li>
            <li>You must follow <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="text-maroon-600 underline underline-offset-2">@{INSTAGRAM_HANDLE}</a> on Instagram from the handle you give us, and keep following until results are announced. We check winners before announcing; entries that don&rsquo;t follow are disqualified.</li>
            <li>Your photo must be your own, show you (or the person whose permission you have) wearing PYAR, and must not contain anything offensive. We may decline any entry.</li>
            <li>Winners are chosen by the PYAR team on style, creativity and photo quality — this is a judged contest, not a lucky draw.</li>
            <li>Winners are announced on this page and notified by email after the month closes. The prize must be claimed within 7 days of notification; it cannot be exchanged for cash.</li>
            <li>Every entrant who doesn&rsquo;t win receives a ₹{CONSOLATION_AMOUNT} off code by email when results are announced. It can be used once per customer, on an order placed while signed in.</li>
            <li>By entering, you allow PYAR to show your photo, first name and Instagram handle on its website and social media. You can ask us to remove it at any time.</li>
            <li>We use your details only to run this contest, and send you offers only if you tick that box.</li>
            <li>Winners may also be featured on our Instagram, <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="text-maroon-600 underline underline-offset-2">@{INSTAGRAM_HANDLE}</a>. This contest is not sponsored, endorsed or administered by Instagram or Meta.</li>
          </ol>
          <p className="mt-6 text-ink-700">
            Questions? <Link href="/contact" className="text-maroon-600 underline underline-offset-2">Contact us</Link>.
          </p>
        </div>
      </section>
    </div>
  );
}
