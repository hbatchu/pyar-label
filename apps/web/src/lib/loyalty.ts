import type { PrismaTransactionClient } from './db';

/**
 * Pyar points economics (see /admin/flags → "Pyar Points"):
 *  - Earn 2 points per ₹100 paid  (2% back)
 *  - 1 point = ₹1 when redeemed
 *  - Points may cover at most 20% of an order's subtotal
 *
 * All earning/redeeming is gated by the `loyalty` feature flag at the call site.
 */
export const EARN_RATE = 0.02; // 2 points per ₹100
export const POINT_VALUE_INR = 1; // ₹ per point on redemption
export const REDEEM_CAP_FRACTION = 0.2; // max share of subtotal payable with points

/** Points earned for an amount actually paid (rounded down). */
export function pointsEarnedFor(amountPaid: number): number {
  return Math.max(0, Math.floor(amountPaid * EARN_RATE));
}

/** Most points a customer may redeem against a given subtotal, capped by balance. */
export function maxRedeemablePoints(subtotal: number, balance: number): number {
  const capByOrder = Math.floor((subtotal * REDEEM_CAP_FRACTION) / POINT_VALUE_INR);
  return Math.max(0, Math.min(balance, capByOrder));
}

/** ₹ value of a number of points. */
export const pointsToInr = (points: number): number => points * POINT_VALUE_INR;

type Tx = PrismaTransactionClient;

/** Credit points to a user and write the ledger row. Call inside a transaction. */
export async function creditPoints(
  tx: Tx,
  opts: { userId: string; points: number; orderId?: string; reason?: 'EARN' | 'REVERSAL' | 'ADJUST'; note?: string },
): Promise<void> {
  if (opts.points <= 0) return;
  await tx.user.update({ where: { id: opts.userId }, data: { loyaltyPoints: { increment: opts.points } } });
  await tx.loyaltyTransaction.create({
    data: { userId: opts.userId, delta: opts.points, reason: opts.reason ?? 'EARN', orderId: opts.orderId, note: opts.note },
  });
}

/** Debit points from a user (clamped to the current balance) and write the ledger row. */
export async function debitPoints(
  tx: Tx,
  opts: { userId: string; points: number; orderId?: string; note?: string },
): Promise<number> {
  if (opts.points <= 0) return 0;
  const user = await tx.user.findUnique({ where: { id: opts.userId }, select: { loyaltyPoints: true } });
  const spend = Math.min(opts.points, user?.loyaltyPoints ?? 0);
  if (spend <= 0) return 0;
  await tx.user.update({ where: { id: opts.userId }, data: { loyaltyPoints: { decrement: spend } } });
  await tx.loyaltyTransaction.create({
    data: { userId: opts.userId, delta: -spend, reason: 'REDEEM', orderId: opts.orderId, note: opts.note },
  });
  return spend;
}
