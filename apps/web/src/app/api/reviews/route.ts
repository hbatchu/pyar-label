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
});

/** Only customers who bought the product can review it; staff approve before it is public. */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Sign in to write a review' }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  const { productId, ...review } = parsed.data;
  const userId = session.user.id;

  const purchase = await prisma.orderLine.findFirst({
    where: { variant: { productId }, order: { userId, status: { in: SOLD_STATUSES } } },
    select: { id: true },
  });
  if (!purchase) return NextResponse.json({ error: 'You can review this once you have bought it' }, { status: 403 });

  const data = { ...review, authorName: session.user.name ?? 'PYAR customer', verified: true, approved: false };
  await prisma.review.upsert({
    where: { productId_userId: { productId, userId } },
    create: { ...data, productId, userId },
    update: data,
  });
  return NextResponse.json({ ok: true });
}
