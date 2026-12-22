import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { assignAwb, generateLabel, generatePickup } from '@/lib/shiprocket';

const bodySchema = z.object({ action: z.enum(['awb', 'label', 'pickup']) });

export async function POST(req: Request, { params }: { params: { orderNumber: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user || !['ADMIN', 'SUPERADMIN', 'STAFF'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const { action } = bodySchema.parse(await req.json());

  const order = await prisma.order.findUnique({
    where: { orderNumber: params.orderNumber },
    include: { shipments: true },
  });
  if (!order || order.shipments.length === 0) {
    return NextResponse.json({ error: 'No shipment yet' }, { status: 404 });
  }
  const ship = order.shipments[0];
  const spId = Number(ship.providerShipmentId);

  try {
    if (action === 'awb') {
      const res = await assignAwb(spId);
      await prisma.shipment.update({
        where: { id: ship.id },
        data: {
          awbNumber: res.response.data.awb_code,
          courierName: res.response.data.courier_name,
          courierId: res.response.data.courier_company_id,
          status: 'AWB_GENERATED',
        },
      });
    } else if (action === 'label') {
      const res = await generateLabel([spId]);
      await prisma.shipment.update({
        where: { id: ship.id },
        data: { labelUrl: res.label_url },
      });
    } else if (action === 'pickup') {
      const res = await generatePickup([spId]);
      await prisma.shipment.update({
        where: { id: ship.id },
        data: {
          pickupScheduledAt: new Date(res.response.pickup_scheduled_date),
          pickupToken: res.response.pickup_token_number,
          status: 'PICKED_UP',
        },
      });
      await prisma.order.update({
        where: { id: order.id },
        data: { status: 'AWAITING_PICKUP' },
      });
    }

    await prisma.auditLog.create({
      data: {
        actorUserId: session.user.id,
        action: `shipment.${action}`,
        entityType: 'Shipment',
        entityId: ship.id,
      },
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}
