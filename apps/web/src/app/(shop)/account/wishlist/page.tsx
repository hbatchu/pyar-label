import type { Metadata } from 'next';
import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { cardInclude, toCards } from '@/lib/catalog';
import { ProductGrid } from '@/components/shop/product-card';
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({ title: 'Wishlist', path: '/account/wishlist', noIndex: true });

export default async function WishlistPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;
  const items = await prisma.wishlistItem.findMany({
    where: { userId: session.user.id, product: { status: 'ACTIVE' } },
    orderBy: { addedAt: 'desc' },
    include: { product: { include: cardInclude } },
  });
  const products = await toCards(items.map((i) => i.product));

  return (
    <div className="container py-12">
      <h1 className="mb-10 font-display text-display-lg text-maroon-600">Your wishlist</h1>
      {products.length ? <ProductGrid products={products} /> : (
        <p className="text-lg">Tap the heart on any piece to save it here. <Link href="/collections/all" className="text-maroon-600 underline">Browse everything</Link></p>
      )}
    </div>
  );
}
