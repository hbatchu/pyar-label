import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { SOLD_STATUSES, visibleReviews } from '@/lib/catalog';
import { formatDate } from '@/lib/format';
import { ReviewForm } from './review-form';
import { Stars } from './social-proof';

export async function Reviews({ productId }: { productId: string }) {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  const [reviews, purchase] = await Promise.all([
    prisma.review.findMany({ where: { productId, ...visibleReviews }, orderBy: { createdAt: 'desc' } }),
    userId
      ? prisma.orderLine.findFirst({
          where: { variant: { productId }, order: { userId, status: { in: SOLD_STATUSES } } },
          select: { id: true },
        })
      : null,
  ]);
  const average = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  return (
    <section id="reviews" className="mt-20 scroll-mt-44 border-t border-ivory-300 pt-12">
      <h2 className="font-display text-4xl text-maroon-600">Customer reviews</h2>
      <div className="mt-8 grid gap-12 md:grid-cols-[18rem_1fr]">
        <div>
          {reviews.length > 0 ? (
            <>
              <p className="flex items-center gap-3"><span className="text-5xl text-ink-900">{average.toFixed(1)}</span><Stars rating={average} className="h-6 w-6" /></p>
              <p className="mt-1">{reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}</p>
              <ul className="mt-5 space-y-2">
                {[5, 4, 3, 2, 1].map((n) => {
                  const count = reviews.filter((r) => r.rating === n).length;
                  return (
                    <li key={n} className="grid grid-cols-[3.5rem_1fr_1.5rem] items-center gap-2">
                      <span>{n} star</span>
                      <span className="h-2 bg-ivory-300"><span className="block h-full bg-gold-400" style={{ width: `${(count / reviews.length) * 100}%` }} /></span>
                      <span className="text-right">{count}</span>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <p className="text-lg">No reviews yet. Bought this piece? Yours can be the first.</p>
          )}
        </div>
        <div>
          <ul className="divide-y divide-ivory-300">
            {reviews.map((r) => (
              <li key={r.id} className="py-5 first:pt-0">
                <Stars rating={r.rating} />
                {r.title && <p className="mt-1 text-lg font-medium text-ink-900">{r.title}</p>}
                {r.body && <p className="mt-1 max-w-prose">{r.body}</p>}
                <p className="mt-2 text-sm text-ink-700">{r.authorName ?? 'PYAR customer'}, {formatDate(r.createdAt)}{r.verified && ', verified purchase'}</p>
              </li>
            ))}
          </ul>
          {purchase ? <div className="mt-8 max-w-lg"><ReviewForm productId={productId} /></div> : (
            <p className="mt-6 text-ink-700">Reviews can be written by customers who bought this piece, while signed in.</p>
          )}
        </div>
      </div>
    </section>
  );
}
