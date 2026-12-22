import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getOrCreateCart } from '@/lib/cart';

const patchSchema = z.object({ quantity: z.number().int().min(1).max(10) });

async function assertLineOwned(id: string) {
  const session = await getServerSession(authOptions);
  const cart = await getOrCreateCart(session?.user?.id);
  const line = await prisma.cartLine.findUnique({ where: { id } });
  if (!line || line.cartId !== cart.id) return null;
  return line;
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  const line = await assertLineOwned(params.id);
  if (!line) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  await prisma.cartLine.update({ where: { id: params.id }, data: { quantity: parsed.data.quantity } });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const line = await assertLineOwned(params.id);
  if (!line) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  await prisma.cartLine.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
