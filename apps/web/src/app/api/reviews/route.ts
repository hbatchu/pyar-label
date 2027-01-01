import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { SOLD_STATUSES } from '@/lib/catalog';

const schema = z.object({
  productId: z.string().cuid(),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(80).optional(),
  body: z.string().trim().min(5, 'Tell us a little more').max(1000),
  authorName: z.string().trim().max(80).optional(),
});

/**
 * Whether the signed-in visitor has a review for this product awaiting
 * approval. Asked by the browser so the product page can stay CDN-cached.
 */
export async function GET(req: Request) {
  const productId = new URL(req.url).searchParams.get('productId') ?? '';
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  let pending = false;
  if (userId && z.string().cuid().safeParse(productId).success) {
    pending = Boolean(
      await prisma.review.findFirst({ where: { productId, userId, approved: false }, select: { id: true } }),
    );
  }
  return NextResponse.json({ pending }, { headers: { 'Cache-Control': 'private, no-store' } });
}

/**
 * Anyone can review a product — no sign-in or purchase needed. Signed-in
 * buyers are marked "verified purchase". Staff still approve every review
 * before it is public.
 */
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  const { productId, authorName, ...review } = parsed.data;

  const product = await prisma.product.findUnique({ where: { id: productId }, select: { id: true } });
  if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 });

  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;

  if (!userId) {
    if (!authorName || authorName.length < 2) {
      return NextResponse.json({ error: 'Please add your name' }, { status: 400 });
    }
    await prisma.review.create({
      data: { ...review, productId, authorName, verified: false, approved: false },
    });
    return NextResponse.json({ ok: true });
  }

  const purchase = await prisma.orderLine.findFirst({
    where: { variant: { productId }, order: { userId, status: { in: SOLD_STATUSES } } },
    select: { id: true },
  });
  const data = {
    ...review,
    authorName: authorName || session.user.name || 'PYAR customer',
    verified: Boolean(purchase),
    approved: false,
  };
  await prisma.review.upsert({
    where: { productId_userId: { productId, userId } },
    create: { ...data, productId, userId },
    update: data,
  });
  return NextResponse.json({ ok: true });
}
