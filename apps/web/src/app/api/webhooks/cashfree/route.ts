import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import {
  verifyCashfreeWebhook,
  mapCashfreeStatus,
  mapCashfreeMethod,
} from '@/lib/cashfree';
import { sendEmailAsync } from '@/lib/email';
import { renderOrderConfirmationEmail } from '@/lib/emails/order-confirmation';
import { isFlagEnabled } from '@/lib/flags';
import { pointsEarnedFor, creditPoints, debitPoints } from '@/lib/loyalty';
import { revalidateStock } from '@/lib/revalidate-stock';

/**
 * Cashfree webhook — Orders / Payments / Refunds.
 * - Verifies signature with HMAC-SHA256
 * - Idempotent by payment id
 * - Transitions order → CONFIRMED on first SUCCESS
 * - Sends confirmation email. Fulfillment is manual: an admin later adds the
 *   tracking id + courier on the order, which surfaces on the customer page.
 */
export async function POST(req: Request) {
  const rawBody = await req.text();
  const signature = req.headers.get('x-webhook-signature') ?? '';
  const timestamp = req.headers.get('x-webhook-timestamp') ?? '';

  if (!verifyCashfreeWebhook(rawBody, signature, timestamp)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  const event = JSON.parse(rawBody) as {
    type: string;
    data: {
      order?: { order_id: string };
      payment?: {
        cf_payment_id: string;
        payment_status: string;
        payment_amount: number;
        payment_group?: string;
        bank_reference?: string;
      };
    };
  };

  const orderNumber = event.data.order?.order_id;
  const payment = event.data.payment;
  if (!orderNumber || !payment) return NextResponse.json({ ok: true });

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { lines: true, shippingAddress: true, payments: true },
  });
  if (!order) return NextResponse.json({ ok: true });

  // Idempotency — already recorded?
  const seen = order.payments.find((p) => p.providerPaymentId === payment.cf_payment_id);
  const newStatus = mapCashfreeStatus(payment.payment_status);

  if (seen) {
    if (seen.status === newStatus) return NextResponse.json({ ok: true });
    await prisma.payment.update({
      where: { id: seen.id },
      data: { status: newStatus, rawCallbackResponse: event as unknown as object },
    });
  } else {
    await prisma.payment.updateMany({
      where: { orderId: order.id, status: 'INITIATED' },
      data: {
        providerPaymentId: payment.cf_payment_id,
        status: newStatus,
        method: mapCashfreeMethod(payment.payment_group),
        rawCallbackResponse: event as unknown as object,
        completedAt: newStatus === 'SUCCESS' ? new Date() : null,
      },
    });
  }

  if (newStatus === 'SUCCESS' && order.status === 'PENDING') {
    const loyaltyOn = await isFlagEnabled('loyalty');
    const earnPoints = loyaltyOn && order.userId ? pointsEarnedFor(Number(order.grandTotal)) : 0;

    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: order.id },
        data: { status: 'CONFIRMED', pointsEarned: earnPoints },
      });

      // Pyar points: spend what was redeemed at checkout, then award what's earned.
      if (loyaltyOn && order.userId) {
        if (order.pointsRedeemed > 0) {
          await debitPoints(tx, { userId: order.userId, points: order.pointsRedeemed, orderId: order.id, note: order.orderNumber });
        }
        if (earnPoints > 0) {
          await creditPoints(tx, { userId: order.userId, points: earnPoints, orderId: order.id, note: order.orderNumber });
        }
      }
      await tx.orderEvent.create({
        data: { orderId: order.id, type: 'payment.success', payload: event as unknown as object },
      });
      // Consume reservation → actual stock decrement
      for (const line of order.lines) {
        const inv = await tx.inventoryItem.findFirst({ where: { variantId: line.variantId } });
        if (!inv) continue;
        await tx.inventoryItem.update({
          where: { id: inv.id },
          data: {
            quantity: { decrement: line.quantity },
            reserved: { decrement: line.quantity },
          },
        });
        await tx.stockMovement.create({
          data: {
            variantId: line.variantId,
            locationId: inv.locationId,
            delta: -line.quantity,
            reason: 'SALE',
            reference: order.orderNumber,
          },
        });
      }
    });

    // Fire-and-forget side effect: confirmation email. Fulfillment/tracking is
    // handled manually by an admin from the order page after dispatch.
    const to = order.guestEmail ?? order.shippingAddress?.email;
    if (to && order.shippingAddress) {
      sendEmailAsync({
        to,
        subject: `Your PYAR order ${order.orderNumber} is confirmed`,
        html: await renderOrderConfirmationEmail({
          orderNumber: order.orderNumber,
          customerName: order.shippingAddress.fullName,
          placedAt: order.placedAt,
          lines: order.lines.map((l) => ({
            title: l.productTitle,
            variantTitle: l.variantTitle,
            quantity: l.quantity,
            lineTotal: Number(l.lineTotal),
            imageUrl: l.imageUrl ?? undefined,
          })),
          subtotal: Number(order.subtotal),
          shipping: Number(order.shippingTotal),
          discount: Number(order.discountTotal),
          tax: Number(order.taxTotal),
          grandTotal: Number(order.grandTotal),
          pointsRedeemed: order.pointsRedeemed,
          paymentMethod: mapCashfreeMethod(payment.payment_group),
          shippingAddress: {
            fullName: order.shippingAddress.fullName,
            line1: order.shippingAddress.line1,
            line2: order.shippingAddress.line2,
            landmark: order.shippingAddress.landmark,
            city: order.shippingAddress.city,
            state: order.shippingAddress.state,
            pincode: order.shippingAddress.pincode,
            phone: order.shippingAddress.phone,
          },
        }),
      });
    }
  }

  if (newStatus === 'FAILED' && order.status === 'PENDING') {
    // Release reservations so stock returns to the pool
    await prisma.$transaction(async (tx) => {
      for (const line of order.lines) {
        const inv = await tx.inventoryItem.findFirst({ where: { variantId: line.variantId } });
        if (inv) {
          await tx.inventoryItem.update({
            where: { id: inv.id },
            data: { reserved: { decrement: Math.min(inv.reserved, line.quantity) } },
          });
        }
      }
      await tx.order.update({ where: { id: order.id }, data: { status: 'FAILED' } });
      await tx.orderEvent.create({
        data: { orderId: order.id, type: 'payment.failed', payload: event as unknown as object },
      });
    });
    // Released stock is available again — refresh the cached product pages.
    await revalidateStock({ variantIds: order.lines.map((l) => l.variantId) });
  }

  return NextResponse.json({ ok: true });
}
