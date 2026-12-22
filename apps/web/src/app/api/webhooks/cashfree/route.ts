import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import {
  verifyCashfreeWebhook,
  mapCashfreeStatus,
  mapCashfreeMethod,
} from '@/lib/cashfree';
import { sendEmailAsync } from '@/lib/email';
import { renderOrderConfirmationEmail } from '@/lib/emails/order-confirmation';
import { createShiprocketOrder } from '@/lib/shiprocket';

/**
 * Cashfree webhook — Orders / Payments / Refunds.
 * - Verifies signature with HMAC-SHA256
 * - Idempotent by payment id
 * - Transitions order → CONFIRMED on first SUCCESS
 * - Fires ShipRocket order creation + confirmation email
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
    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: order.id },
        data: { status: 'CONFIRMED' },
      });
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

    // Fire-and-forget side effects
    if (order.shippingAddress) {
      try {
        const sr = await createShiprocketOrder({
          orderNumber: order.orderNumber,
          placedAt: order.placedAt,
          billingName: order.shippingAddress.fullName,
          billingAddress: [order.shippingAddress.line1, order.shippingAddress.line2].filter(Boolean).join(', '),
          billingCity: order.shippingAddress.city,
          billingState: order.shippingAddress.state,
          billingPincode: order.shippingAddress.pincode,
          billingCountry: order.shippingAddress.country,
          billingEmail: order.shippingAddress.email ?? order.guestEmail ?? '',
          billingPhone: order.shippingAddress.phone,
          shippingIsBilling: true,
          items: order.lines.map((l) => ({
            name: l.productTitle,
            sku: l.sku,
            units: l.quantity,
            sellingPrice: Number(l.unitPrice),
            hsn: l.hsnCode ?? undefined,
          })),
          paymentMethod: 'Prepaid',
          subTotal: Number(order.subtotal),
          weightKg: Math.max(0.5, order.lines.reduce((s) => s + 0.6, 0)),
        });
        await prisma.shipment.create({
          data: {
            orderId: order.id,
            providerShipmentId: String(sr.shipment_id),
            providerOrderId: String(sr.order_id),
            status: 'MANIFESTED',
          },
        });
      } catch (e) {
        console.error('[cashfree webhook] shiprocket create failed', e);
      }
    }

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
          shippingAddress: {
            fullName: order.shippingAddress.fullName,
            line1: order.shippingAddress.line1,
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
  }

  return NextResponse.json({ ok: true });
}
