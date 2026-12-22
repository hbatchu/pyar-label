import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { getOrCreateCart } from '@/lib/cart';

const addSchema = z.object({
  variantId: z.string().cuid(),
  quantity: z.number().int().min(1).max(10).default(1),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = addSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Bad request' }, { status: 400 });

  const session = await getServerSession(authOptions);
  const cart = await getOrCreateCart(session?.user?.id);

  const variant = await prisma.productVariant.findUnique({
    where: { id: parsed.data.variantId },
    include: { inventoryItems: true },
  });
  if (!variant || !variant.active) return NextResponse.json({ error: 'Item not available' }, { status: 404 });

  const available = variant.inventoryItems.reduce((s, ii) => s + Math.max(0, ii.quantity - ii.reserved), 0);
  const existingLine = cart.lines.find((l) => l.variantId === variant.id);
  const desiredQty = (existingLine?.quantity ?? 0) + parsed.data.quantity;
  if (desiredQty > available) {
    return NextResponse.json({ error: 'Not enough stock' }, { status: 409 });
  }

  await prisma.cartLine.upsert({
    where: { cartId_variantId: { cartId: cart.id, variantId: variant.id } },
    update: { quantity: desiredQty, unitPrice: variant.price },
    create: {
      cartId: cart.id,
      variantId: variant.id,
      quantity: parsed.data.quantity,
      unitPrice: variant.price,
    },
  });

  return NextResponse.json({ ok: true });
}
