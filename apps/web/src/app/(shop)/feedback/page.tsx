import type { Metadata } from 'next';
import Image from 'next/image';
import { prisma } from '@/lib/db';
import { buildMetadata } from '@/lib/seo';
import { FeedbackForm } from '@/components/shop/feedback-form';
import { Reveal } from '@/components/motion/reveal';
import { SpotlightCard } from '@/components/motion/spotlight-card';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildMetadata({
  title: 'Share your feedback | PYAR The Ethnic Label',
  description: 'Bought a PYAR piece in store or on WhatsApp? Tell us how you loved it — enter your dress code and share your feedback.',
});

function formatDate(d: Date) {
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default async function FeedbackPage() {
  const feedback = await prisma.feedback.findMany({
    where: { hidden: false },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  return (
    <div className="container py-12 md:py-16">
      <Reveal className="mx-auto max-w-2xl text-center">
        <h1 className="font-display text-4xl text-maroon-600 md:text-5xl">Dress code feedback</h1>
        <p className="mt-3 text-lg text-ink-700">
          Bought a PYAR piece in store or over WhatsApp? Share how it fit and felt. Just enter the dress
          code(s) from your tag or invoice — no account needed.
        </p>
      </Reveal>

      <div className="mx-auto mt-10 max-w-2xl">
        <FeedbackForm />
      </div>

      <section className="mx-auto mt-16 max-w-4xl">
        <h2 className="font-display text-2xl text-maroon-600 md:text-3xl">What customers are saying</h2>
        {feedback.length === 0 ? (
          <p className="mt-6 text-ink-600">No feedback yet — be the first to share yours above.</p>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {feedback.map((f, i) => (
              <Reveal key={f.id} className="h-full" delay={(i % 2) * 0.08} y={20}>
              <SpotlightCard className="flex h-full flex-col rounded-lg border border-ivory-300 bg-ivory-50 p-5">
                {f.photoUrl && (
                  <div className="relative mb-4 aspect-[4/3] w-full overflow-hidden rounded-md bg-ivory-200">
                    <Image src={f.photoUrl} alt="" fill sizes="(min-width:640px) 50vw, 100vw" className="object-cover" />
                  </div>
                )}
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {f.dressCodes.map((c) => (
                    <span
                      key={c}
                      className="rounded-full border border-gold-300 bg-white px-2.5 py-0.5 text-xs font-medium tracking-wide text-maroon-700"
                    >
                      {c}
                    </span>
                  ))}
                </div>
                <p className="flex-1 whitespace-pre-line text-ink-800">{f.body}</p>
                <p className="mt-3 text-sm text-ink-500">
                  {f.name ? <span className="font-medium text-ink-700">{f.name}</span> : 'Store customer'}
                  <span className="mx-1.5">·</span>
                  {formatDate(f.createdAt)}
                </p>
              </SpotlightCard>
              </Reveal>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
