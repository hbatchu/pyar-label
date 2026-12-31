import Image from 'next/image';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { visibleReviews } from '@/lib/catalog';
import { formatDate } from '@/lib/format';
import { ReviewForm } from './review-form';
import { Stars } from './social-proof';

export async function Reviews({ productId, productCode }: { productId: string; productCode?: string | null }) {
  const session = await getServerSession(authOptions);
  const [reviews, feedback] = await Promise.all([
    prisma.review.findMany({ where: { productId, ...visibleReviews }, orderBy: { createdAt: 'desc' } }),
    // Feedback from the public /feedback page that names this product's dress code.
    productCode
      ? prisma.feedback.findMany({
          where: { hidden: false, dressCodes: { has: productCode.trim().toUpperCase() } },
          orderBy: { createdAt: 'desc' },
          take: 30,
        })
      : Promise.resolve([]),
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
            <p className="text-lg">No reviews yet. Yours can be the first.</p>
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
          <div className="mt-8 max-w-lg"><ReviewForm productId={productId} signedIn={Boolean(session?.user?.id)} /></div>
        </div>
      </div>

      {feedback.length > 0 && (
        <div className="mt-14">
          <h3 className="font-display text-2xl text-maroon-600 md:text-3xl">Feedback from our store customers</h3>
          <ul className="mt-6 grid gap-6 sm:grid-cols-2">
            {feedback.map((f) => (
              <li key={f.id} className="flex flex-col border border-ivory-300 bg-ivory-50 p-5">
                {f.photoUrl && (
                  <div className="relative mb-4 aspect-[4/3] w-full overflow-hidden rounded-md bg-ivory-200">
                    <Image src={f.photoUrl} alt="" fill sizes="(min-width:640px) 40vw, 100vw" className="object-cover" />
                  </div>
                )}
                <p className="flex-1 whitespace-pre-line text-ink-800">{f.body}</p>
                <p className="mt-3 text-sm text-ink-700">
                  {f.name || 'Store customer'}, {formatDate(f.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
