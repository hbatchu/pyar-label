import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { getOrCreateCart } from '@/lib/cart';
import { evaluateCoupon } from '@/lib/coupon';

const schema = z.object({ code: z.string().trim().min(1).max(32) });

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Enter a coupon code.' }, { status: 400 });

  const session = await getServerSession(authOptions);
  const cart = await getOrCreateCart(session?.user?.id);
  if (cart.lines.length === 0) {
    return NextResponse.json({ error: 'Your bag is empty.' }, { status: 400 });
  }

  const { applied, error } = await evaluateCoupon(parsed.data.code, cart);
  if (error || !applied) return NextResponse.json({ error: error ?? 'Invalid coupon.' }, { status: 400 });

  await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: applied.code } });
  return NextResponse.json({ ok: true, code: applied.code, discount: applied.discount });
}

export async function DELETE() {
  const session = await getServerSession(authOptions);
  const cart = await getOrCreateCart(session?.user?.id);
  await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: null } });
  return NextResponse.json({ ok: true });
}
