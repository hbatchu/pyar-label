import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerSession } from 'next-auth';
import { Prisma, type OrderStatus, type ShipmentStatus } from '@prisma/client';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';

/**
 * Manual fulfillment: an admin enters the tracking id + shipping partner for an
 * order after dispatch. There is no courier API — the values are saved on the
 * order's Shipment and surface on the customer's order page.
 */
const bodySchema = z.object({
  courierName: z.string().trim().min(1, 'Shipping partner is required').max(100),
  awbNumber: z.string().trim().min(1, 'Tracking id is required').max(100),
  trackingUrl: z
    .string()
    .trim()
    .url('Enter a valid URL')
    .max(500)
    .optional()
    .or(z.literal('')),
  status: z.enum(['SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED']).default('SHIPPED'),
});

// How each admin-selected status maps onto the shipment + the order.
const STATUS_MAP: Record<
  'SHIPPED' | 'OUT_FOR_DELIVERY' | 'DELIVERED',
  { shipment: ShipmentStatus; order: OrderStatus }
> = {
  SHIPPED: { shipment: 'IN_TRANSIT', order: 'SHIPPED' },
  OUT_FOR_DELIVERY: { shipment: 'OUT_FOR_DELIVERY', order: 'OUT_FOR_DELIVERY' },
  DELIVERED: { shipment: 'DELIVERED', order: 'DELIVERED' },
};

export async function POST(req: Request, { params }: { params: { orderNumber: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user || !['ADMIN', 'SUPERADMIN', 'STAFF'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const parsed = bodySchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid input' },
      { status: 400 },
    );
  }
  const { courierName, awbNumber, status } = parsed.data;
  const trackingUrl = parsed.data.trackingUrl ? parsed.data.trackingUrl : null;

  const order = await prisma.order.findUnique({
    where: { orderNumber: params.orderNumber },
    include: { shipments: { orderBy: { createdAt: 'asc' } } },
  });
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

  const map = STATUS_MAP[status];
  const now = new Date();
  const existing = order.shipments[0];

  try {
    const result = await prisma.$transaction(async (tx) => {
      const shipment = existing
        ? await tx.shipment.update({
            where: { id: existing.id },
            data: {
              provider: 'manual',
              courierName,
              awbNumber,
              trackingUrl,
              status: map.shipment,
              shippedAt: existing.shippedAt ?? now,
              deliveredAt: status === 'DELIVERED' ? existing.deliveredAt ?? now : existing.deliveredAt,
            },
          })
        : await tx.shipment.create({
            data: {
              orderId: order.id,
              provider: 'manual',
              courierName,
              awbNumber,
              trackingUrl,
              status: map.shipment,
              shippedAt: now,
              deliveredAt: status === 'DELIVERED' ? now : null,
            },
          });

      await tx.order.update({
        where: { id: order.id },
        data: {
          status: map.order,
          fulfilledAt: status === 'DELIVERED' ? order.fulfilledAt ?? now : order.fulfilledAt,
        },
      });

      await tx.orderEvent.create({
        data: {
          orderId: order.id,
          type: 'shipment.updated',
          payload: { courierName, awbNumber, status: map.order },
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: session.user.id,
          action: 'shipment.manual_update',
          entityType: 'Shipment',
          entityId: shipment.id,
        },
      });

      return shipment;
    });

    return NextResponse.json({ ok: true, shipment: result });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return NextResponse.json(
        { error: 'That tracking id is already on another order' },
        { status: 409 },
      );
    }
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Failed to save tracking' },
      { status: 500 },
    );
  }
}
