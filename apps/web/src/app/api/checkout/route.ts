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
import { sendEmailAsync } from '@/lib/email';
import { renderOrderConfirmationEmail } from '@/lib/emails/order-confirmation';

const schema = z.object({
  email: z.string().email(),
  phone: z.string().regex(/^[6-9]\d{9}$/),
  fullName: z.string().min(2),
  line1: z.string().min(3),
  line2: z.string().optional(),
  city: z.string().min(2),
  state: z.string().min(2),
  pincode: z.string().regex(/^\d{6}$/),
  paymentMethod: z.enum(['PREPAID', 'COD']),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  const data = parsed.data;

  if (data.paymentMethod === 'COD' && process.env.ENABLE_COD !== 'true') {
    return NextResponse.json({ error: 'COD unavailable right now' }, { status: 400 });
  }

  const session = await getServerSession(authOptions);
  const cart = await getOrCreateCart(session?.user?.id);
  if (cart.lines.length === 0) return NextResponse.json({ error: 'Cart is empty' }, { status: 400 });

  // Re-validate the coupon at checkout time (cart may have changed since it was applied).
  const applied = cart.couponCode ? (await evaluateCoupon(cart.couponCode, cart)).applied : undefined;
  const totals = computeTotals(cart, { couponDiscount: applied?.discount ?? 0 });

  // Transactionally: create address, order, lines; reserve stock
  const order = await prisma.$transaction(async (tx) => {
    const addr = await tx.address.create({
      data: {
        userId: session?.user?.id ?? null,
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

  // Dispatch to Cashfree (or short-circuit COD)
  if (data.paymentMethod === 'COD') {
    await prisma.order.update({
      where: { id: order.id },
      data: { status: 'CONFIRMED' },
    });
    await prisma.payment.create({
      data: {
        orderId: order.id,
        provider: 'cod',
        status: 'PENDING',
        method: 'COD',
        amount: order.grandTotal,
      },
    });
    // Clear cart
    await prisma.cartLine.deleteMany({ where: { cartId: cart.id } });

    sendEmailAsync({
      to: data.email,
      subject: `Your PYAR order ${order.orderNumber} is confirmed`,
      html: await renderOrderConfirmationEmail(buildEmailFromOrder(order, cart, data, totals)),
    });

    return NextResponse.json({ orderNumber: order.orderNumber, mode: 'COD' });
  }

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

function buildEmailFromOrder(
  order: Awaited<ReturnType<typeof prisma.order.create>> & { lines: Array<Prisma.OrderLineUncheckedCreateInput> },
  cart: Awaited<ReturnType<typeof getOrCreateCart>>,
  data: z.infer<typeof schema>,
  totals: ReturnType<typeof computeTotals>,
) {
  return {
    orderNumber: order.orderNumber,
    customerName: data.fullName,
    placedAt: order.placedAt,
    lines: cart.lines.map((l) => ({
      title: l.variant.product.title,
      variantTitle: l.variant.title,
      quantity: l.quantity,
      lineTotal: Number(l.unitPrice) * l.quantity,
      imageUrl: l.variant.product.media[0]?.url,
    })),
    subtotal: totals.subtotal,
    shipping: totals.shipping,
    discount: totals.discount,
    tax: totals.tax,
    grandTotal: totals.grandTotal,
    shippingAddress: {
      fullName: data.fullName,
      line1: data.line1,
      city: data.city,
      state: data.state,
      pincode: data.pincode,
      phone: data.phone,
    },
  };
}
