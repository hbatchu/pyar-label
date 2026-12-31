import Image from 'next/image';
import { getServerSession } from 'next-auth';
import { Clock, Store } from 'lucide-react';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { visibleReviews } from '@/lib/catalog';
import { formatDate } from '@/lib/format';
import { ReviewForm } from './review-form';
import { Stars } from './social-proof';
import { Reveal } from '@/components/motion/reveal';
import { CountUp } from '@/components/motion/count-up';

type Entry =
  | { kind: 'review'; id: string; createdAt: Date; rating: number; title: string | null; body: string | null; author: string; verified: boolean }
  | { kind: 'feedback'; id: string; createdAt: Date; body: string; author: string; photoUrl: string | null };

/**
 * Customer reviews for a product. Combines approved star reviews with
 * feedback from the public /feedback page that names this product's dress
 * code, so the section never claims "no reviews" while customers have spoken.
 */
export async function Reviews({ productId, productCode }: { productId: string; productCode?: string | null }) {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  const [reviews, feedback, myPending] = await Promise.all([
    prisma.review.findMany({ where: { productId, ...visibleReviews }, orderBy: { createdAt: 'desc' } }),
    productCode
      ? prisma.feedback.findMany({
          where: { hidden: false, dressCodes: { has: productCode.trim().toUpperCase() } },
          orderBy: { createdAt: 'desc' },
          take: 30,
        })
      : Promise.resolve([]),
    userId
      ? prisma.review.findFirst({ where: { productId, userId, approved: false }, select: { id: true } })
      : Promise.resolve(null),
  ]);

  const entries: Entry[] = [
    ...reviews.map((r) => ({
      kind: 'review' as const,
      id: r.id,
      createdAt: r.createdAt,
      rating: r.rating,
      title: r.title,
      body: r.body,
      author: r.authorName ?? 'PYAR customer',
      verified: r.verified,
    })),
    ...feedback.map((f) => ({
      kind: 'feedback' as const,
      id: f.id,
      createdAt: f.createdAt,
      body: f.body,
      author: f.name || 'Store customer',
      photoUrl: f.photoUrl,
    })),
  ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  const total = entries.length;
  const average = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  return (
    <section id="reviews" className="mt-20 scroll-mt-44 border-t border-ivory-300 pt-12">
      <Reveal>
        <h2 className="font-display text-4xl text-maroon-600">Customer reviews</h2>
      </Reveal>
      <div className="mt-8 grid gap-12 md:grid-cols-[18rem_1fr]">
        <div>
          {reviews.length > 0 ? (
            <>
              <p className="flex items-center gap-3">
                <CountUp to={average} decimals={1} className="text-5xl tabular-nums text-ink-900" />
                <Stars rating={average} className="h-6 w-6" />
              </p>
              <p className="mt-1">
                {total} {total === 1 ? 'review' : 'reviews'}
                {feedback.length > 0 && (
                  <span className="text-ink-700"> · {feedback.length} from store customers</span>
                )}
              </p>
              <ul className="mt-5 space-y-2">
                {[5, 4, 3, 2, 1].map((n) => {
                  const count = reviews.filter((r) => r.rating === n).length;
                  return (
                    <li key={n} className="grid grid-cols-[3.5rem_1fr_1.5rem] items-center gap-2">
                      <span>{n} star</span>
                      <span className="h-2 overflow-hidden rounded-full bg-ivory-300">
                        <span className="block h-full rounded-full bg-gold-400" style={{ width: `${(count / reviews.length) * 100}%` }} />
                      </span>
                      <span className="text-right">{count}</span>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : total > 0 ? (
            <>
              <p className="flex items-center gap-3">
                <span className="text-5xl tabular-nums text-ink-900">{total}</span>
                <Store className="h-8 w-8 text-gold-500" strokeWidth={1.5} />
              </p>
              <p className="mt-1">
                {total === 1 ? 'review' : 'reviews'} from our store customers
              </p>
            </>
          ) : (
            <p className="text-lg">No reviews yet. Yours can be the first.</p>
          )}
        </div>
        <div>
          {myPending && (
            <p className="mb-6 flex items-start gap-2 rounded-md border border-gold-300 bg-gold-200/30 px-4 py-3 text-sm text-ink-800">
              <Clock className="mt-0.5 h-4 w-4 flex-shrink-0 text-gold-500" />
              Thanks — your review has been received and will appear here once our team approves it.
            </p>
          )}
          <ul className="divide-y divide-ivory-300">
            {entries.map((e) => (
              <li key={`${e.kind}-${e.id}`} className="py-6 first:pt-0">
                {e.kind === 'review' ? (
                  <>
                    <Stars rating={e.rating} />
                    {e.title && <p className="mt-1 text-lg font-medium text-ink-900">{e.title}</p>}
                    {e.body && <p className="mt-1 max-w-prose">{e.body}</p>}
                    <p className="mt-2 text-sm text-ink-700">
                      {e.author}, {formatDate(e.createdAt)}
                      {e.verified && <span className="ml-1 font-medium text-sage-500">· Verified purchase</span>}
                    </p>
                  </>
                ) : (
                  <div className="flex gap-4">
                    {e.photoUrl && (
                      <div className="relative h-24 w-20 flex-shrink-0 overflow-hidden rounded-md bg-ivory-200">
                        <Image src={e.photoUrl} alt="" fill sizes="80px" className="object-cover" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1 rounded-full bg-ivory-200 px-2.5 py-0.5 text-xs font-medium text-maroon-700">
                        <Store className="h-3 w-3" /> Store customer
                      </span>
                      <p className="mt-2 max-w-prose whitespace-pre-line">{e.body}</p>
                      <p className="mt-2 text-sm text-ink-700">{e.author}, {formatDate(e.createdAt)}</p>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-8 max-w-lg"><ReviewForm productId={productId} signedIn={Boolean(userId)} /></div>
        </div>
      </div>
    </section>
  );
}
