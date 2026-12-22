import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { mapShiprocketStatus } from '@/lib/shiprocket';

/**
 * ShipRocket webhook — delivery updates.
 * Configure in ShipRocket dashboard with token header x-api-key = SHIPROCKET_WEBHOOK_TOKEN
 */
export async function POST(req: Request) {
  const token = req.headers.get('x-api-key') ?? '';
  if (!process.env.SHIPROCKET_WEBHOOK_TOKEN || token !== process.env.SHIPROCKET_WEBHOOK_TOKEN) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const payload = (await req.json().catch(() => null)) as {
    awb?: string;
    order_id?: string;
    current_status?: string;
    shipment_status?: string;
    current_timestamp?: string;
    etd?: string;
    scans?: Array<{ status: string; date: string; location?: string; activity?: string }>;
  } | null;
  if (!payload) return NextResponse.json({ error: 'Empty body' }, { status: 400 });

  const awb = payload.awb;
  const orderNumber = payload.order_id;
  const shipment =
    (awb ? await prisma.shipment.findUnique({ where: { awbNumber: awb } }) : null) ??
    (orderNumber
      ? await prisma.shipment.findFirst({
          where: { order: { orderNumber } },
          orderBy: { createdAt: 'desc' },
        })
      : null);
  if (!shipment) return NextResponse.json({ ok: true });

  const statusTxt = payload.current_status ?? payload.shipment_status ?? '';
  const mapped = mapShiprocketStatus(statusTxt);

  await prisma.$transaction(async (tx) => {
    await tx.shipment.update({
      where: { id: shipment.id },
      data: {
        status: mapped,
        awbNumber: awb ?? shipment.awbNumber,
        estimatedDeliveryAt: payload.etd ? new Date(payload.etd) : undefined,
        shippedAt: mapped === 'IN_TRANSIT' && !shipment.shippedAt ? new Date() : undefined,
        deliveredAt: mapped === 'DELIVERED' ? new Date() : shipment.deliveredAt,
      },
    });

    for (const s of payload.scans ?? []) {
      await tx.shipmentEvent.create({
        data: {
          shipmentId: shipment.id,
          status: s.status,
          location: s.location,
          message: s.activity,
          occurredAt: new Date(s.date),
          raw: s as unknown as object,
        },
      });
    }

    // Reflect up to the order-level status
    const orderStatus =
      mapped === 'DELIVERED'
        ? 'DELIVERED'
        : mapped === 'OUT_FOR_DELIVERY'
        ? 'OUT_FOR_DELIVERY'
        : mapped === 'IN_TRANSIT' || mapped === 'PICKED_UP'
        ? 'SHIPPED'
        : null;
    if (orderStatus) {
      await tx.order.update({
        where: { id: shipment.orderId },
        data: { status: orderStatus as never },
      });
    }
  });

  return NextResponse.json({ ok: true });
}
