import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';

const schema = z.object({ productId: z.string().cuid() });

const unauthorized = () => NextResponse.json({ error: 'Sign in to use your wishlist' }, { status: 401 });

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return unauthorized();
  const items = await prisma.wishlistItem.findMany({ where: { userId: session.user.id }, select: { productId: true } });
  return NextResponse.json(items.map((i) => i.productId));
}

async function change(req: Request, action: 'add' | 'remove') {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return unauthorized();
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  const key = { userId: session.user.id, productId: parsed.data.productId };

  if (action === 'remove') {
    await prisma.wishlistItem.deleteMany({ where: key });
  } else {
    const product = await prisma.product.findUnique({ where: { id: key.productId }, select: { id: true } });
    if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    await prisma.wishlistItem.upsert({ where: { userId_productId: key }, create: key, update: {} });
  }
  return NextResponse.json({ ok: true });
}

export const POST = (req: Request) => change(req, 'add');
export const DELETE = (req: Request) => change(req, 'remove');
