import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerSession } from 'next-auth';
import { Prisma } from '@prisma/client';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { getOrCreateCart, computeTotals, includedGst } from '@/lib/cart';
import { evaluateCoupon } from '@/lib/coupon';
import { createCashfreeOrder } from '@/lib/cashfree';
import { nextOrderNumber } from '@/lib/format';
import { isFlagEnabled } from '@/lib/flags';
import { maxRedeemablePoints } from '@/lib/loyalty';
import { revalidateStock } from '@/lib/revalidate-stock';

const schema = z.object({
  email: z.string().email(),
  phone: z.string().regex(/^[6-9]\d{9}$/),
  fullName: z.string().min(2),
  line1: z.string().min(3),
  line2: z.string().optional(),
  city: z.string().min(2),
  state: z.string().min(2),
  pincode: z.string().regex(/^\d{6}$/),
  paymentMethod: z.literal('PREPAID').optional(),
  redeemPoints: z.coerce.number().int().min(0).max(1_000_000).optional(),
  // Reuse a saved address (owned by the signed-in user) …
  addressId: z.string().cuid().optional(),
  // … or save the typed address to the account for next time.
  saveAddress: z.coerce.boolean().optional(),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  const data = parsed.data;

  const session = await getServerSession(authOptions);
  const cart = await getOrCreateCart(session?.user?.id);
  if (cart.lines.length === 0) return NextResponse.json({ error: 'Cart is empty' }, { status: 400 });

  // Re-validate the coupon at checkout time (cart may have changed since it was applied).
  const applied = cart.couponCode ? (await evaluateCoupon(cart.couponCode, cart)).applied : undefined;

  // Pyar points redemption — only for signed-in users while the flag is on. 1 point = ₹1,
  // capped at 20% of the subtotal and the user's balance (re-checked server-side).
  let redeemPoints = 0;
  if ((data.redeemPoints ?? 0) > 0 && session?.user?.id && (await isFlagEnabled('loyalty'))) {
    const subtotal = cart.lines.reduce((s, l) => s + Number(l.unitPrice) * l.quantity, 0);
    const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { loyaltyPoints: true } });
    redeemPoints = Math.min(data.redeemPoints ?? 0, maxRedeemablePoints(subtotal, user?.loyaltyPoints ?? 0));
  }

  const totals = computeTotals(cart, { couponDiscount: applied?.discount ?? 0, pointsDiscount: redeemPoints });

  // Transactionally: create address, order, lines; reserve stock
  const order = await prisma.$transaction(async (tx) => {
    // Address: reuse a saved one the user picked, otherwise create a row for this
    // order. Saving to the address book only happens here, at order placement,
    // and only when the shopper ticked "save this address".
    let addr =
      data.addressId && session?.user?.id
        ? await tx.address.findFirst({ where: { id: data.addressId, userId: session.user.id } })
        : null;
    if (!addr) {
      addr = await tx.address.create({
        data: {
          userId: data.saveAddress && session?.user?.id ? session.user.id : null,
          type: 'BOTH',
          fullName: data.fullName,
          phone: data.phone,
          email: data.email,
          line1: data.line1,
          line2: data.line2,
          city: data.city,
          state: data.state,
          pincode: data.pincode,
          country: 'IN',
        },
      });
    }

    const counter = (await tx.order.count()) + 1;
    const orderNumber = nextOrderNumber(counter);

    const created = await tx.order.create({
      data: {
        orderNumber,
        userId: session?.user?.id ?? null,
        guestEmail: session?.user ? null : data.email,
        guestPhone: session?.user ? null : data.phone,
        status: 'PENDING',
        subtotal: new Prisma.Decimal(totals.subtotal),
        discountTotal: new Prisma.Decimal(totals.discount),
        shippingTotal: new Prisma.Decimal(totals.shipping),
        taxTotal: new Prisma.Decimal(totals.tax),
        grandTotal: new Prisma.Decimal(totals.grandTotal),
        couponCode: applied?.code ?? null,
        pointsRedeemed: redeemPoints,
        shippingAddressId: addr.id,
        billingAddressId: addr.id,
        shippingSnapshot: addr as unknown as Prisma.JsonObject,
        billingSnapshot: addr as unknown as Prisma.JsonObject,
        lines: {
          create: cart.lines.map((l) => ({
            variantId: l.variantId,
            productTitle: l.variant.product.title,
            variantTitle: l.variant.title,
            sku: l.variant.sku,
            unitPrice: new Prisma.Decimal(Number(l.unitPrice)),
            quantity: l.quantity,
            taxRate: new Prisma.Decimal(Number(l.variant.product.gstRate ?? 5)),
            taxAmount: new Prisma.Decimal(
              includedGst(Number(l.unitPrice) * l.quantity, Number(l.variant.product.gstRate ?? 5)),
            ),
            lineTotal: new Prisma.Decimal(Number(l.unitPrice) * l.quantity),
            hsnCode: l.variant.product.hsnCode,
            imageUrl: l.variant.product.media[0]?.url,
          })),
        },
      },
      include: { lines: true },
    });

    // Reserve inventory — cheap pessimistic reservation on first warehouse row
    for (const line of cart.lines) {
      const inv = await tx.inventoryItem.findFirst({
        where: { variantId: line.variantId, quantity: { gt: 0 } },
      });
      if (!inv || inv.quantity - inv.reserved < line.quantity) {
        throw new Error(`Out of stock: ${line.variant.product.title}`);
      }
      await tx.inventoryItem.update({
        where: { id: inv.id },
        data: { reserved: { increment: line.quantity } },
      });
    }

    await tx.orderEvent.create({
      data: { orderId: created.id, type: 'order.created', payload: { source: 'checkout' } },
    });

    if (applied) {
      await tx.coupon.update({ where: { code: applied.code }, data: { usageCount: { increment: 1 } } });
    }

    return created;
  });

  // Stock is now held for this order — refresh the cached product pages.
  await revalidateStock({ slugs: cart.lines.map((l) => l.variant.product.slug) });

  // Backfill the profile name for signed-in customers who never set one
  // (e.g. phone-OTP sign-ups), so they're identifiable in the admin Customers
  // list going forward. Only writes when name is currently blank.
  if (session?.user?.id) {
    const parts = data.fullName.trim().split(/\s+/);
    await prisma.user.updateMany({
      where: { id: session.user.id, OR: [{ name: null }, { name: '' }] },
      data: {
        name: data.fullName.trim(),
        firstName: parts[0] || null,
        lastName: parts.slice(1).join(' ') || null,
      },
    });
  }

  // Dispatch to Cashfree (prepaid only)
  const cf = await createCashfreeOrder({
    orderId: order.orderNumber,
    orderAmount: Number(order.grandTotal),
    customerId: session?.user?.id ?? `guest-${order.id}`,
    customerEmail: data.email,
    customerPhone: data.phone,
    customerName: data.fullName,
    returnUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/checkout/callback?order_id={order_id}`,
    notifyUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/api/webhooks/cashfree`,
  });

  await prisma.payment.create({
    data: {
      orderId: order.id,
      provider: 'cashfree',
      providerOrderId: cf.cf_order_id,
      paymentSessionId: cf.payment_session_id,
      status: 'INITIATED',
      amount: new Prisma.Decimal(cf.order_amount),
      rawInitResponse: cf as unknown as Prisma.JsonObject,
    },
  });

  return NextResponse.json({
    orderNumber: order.orderNumber,
    paymentSessionId: cf.payment_session_id,
    mode: 'PREPAID',
  });
}
