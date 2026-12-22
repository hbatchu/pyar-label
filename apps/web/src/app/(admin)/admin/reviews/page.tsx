import Link from 'next/link';
import { prisma } from '@/lib/db';
import { formatDate } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Stars } from '@/components/shop/social-proof';
import { approveReview, deleteReview } from '../actions';

export const dynamic = 'force-dynamic';

export default async function AdminReviewsPage() {
  const reviews = await prisma.review.findMany({
    where: { isSample: false },
    include: { product: { select: { title: true, slug: true } } },
    orderBy: [{ approved: 'asc' }, { createdAt: 'desc' }],
    take: 100,
  });

  return (
    <div>
      <h1 className="font-display text-3xl text-maroon-600">Reviews</h1>
      <p className="mt-2">Customers can review what they have bought. A review is public once you approve it.</p>
      {reviews.length === 0 && <p className="mt-8 text-lg">No customer reviews yet.</p>}
      <ul className="mt-6 divide-y divide-ivory-300">
        {reviews.map((r) => (
          <li key={r.id} className="flex flex-wrap justify-between gap-6 py-5">
            <div className="max-w-prose">
              <Stars rating={r.rating} />
              <p className="mt-1 font-medium">{r.title}</p>
              <p>{r.body}</p>
              <p className="mt-2 text-sm text-ink-700">
                {r.authorName}, {formatDate(r.createdAt)}, on <Link href={`/product/${r.product.slug}`} className="text-maroon-600 underline">{r.product.title}</Link>
              </p>
            </div>
            <div className="flex items-start gap-3">
              {r.approved ? <span className="py-2 text-sm">Public</span> : (
                <form action={approveReview}><input type="hidden" name="id" value={r.id} /><Button size="sm">Approve</Button></form>
              )}
              <form action={deleteReview}><input type="hidden" name="id" value={r.id} /><Button size="sm" variant="secondary">Delete</Button></form>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
