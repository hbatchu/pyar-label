import type { Coupon } from '@prisma/client';
import { prisma } from './db';
import type { CartWithLines } from './cart';

export interface AppliedCoupon {
  code: string;
  title: string | null;
  type: Coupon['type'];
  /** Money taken off the subtotal. */
  discount: number;
  freeShipping: boolean;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

const subtotalOf = (cart: CartWithLines) =>
  cart.lines.reduce((s, l) => s + Number(l.unitPrice) * l.quantity, 0);

/**
 * Validate a coupon code against the current cart and compute the discount.
 * Returns either `applied` (valid) or a human `error` to show the shopper.
 * Pure read — safe to call from server components, the cart API and checkout.
 */
export async function evaluateCoupon(
  code: string,
  cart: CartWithLines,
): Promise<{ applied?: AppliedCoupon; error?: string }> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return { error: 'Enter a coupon code.' };

  const coupon = await prisma.coupon.findUnique({ where: { code: normalized } });
  if (!coupon || !coupon.active) return { error: 'This coupon code is not valid.' };

  const now = new Date();
  if (coupon.startsAt && now < coupon.startsAt) return { error: 'This coupon is not active yet.' };
  if (coupon.endsAt && now > coupon.endsAt) return { error: 'This coupon has expired.' };
  if (coupon.usageLimit != null && coupon.usageCount >= coupon.usageLimit)
    return { error: 'This coupon has been fully redeemed.' };

  // Once-per-customer codes (e.g. GIVEAWAY100). Counts this customer's orders
  // that went through; unpaid, failed and cancelled orders don't use it up.
  if (coupon.perUserLimit != null) {
    if (!cart.userId) return { error: 'Sign in to use this coupon.' };
    const used = await prisma.order.count({
      where: {
        userId: cart.userId,
        couponCode: coupon.code,
        status: { notIn: ['PENDING', 'FAILED', 'CANCELLED'] },
      },
    });
    if (used >= coupon.perUserLimit) return { error: 'You have already used this coupon.' };
  }

  const subtotal = subtotalOf(cart);
  if (subtotal <= 0) return { error: 'Your bag is empty.' };
  if (coupon.minCartTotal != null && subtotal < Number(coupon.minCartTotal))
    return {
      error: `Add ₹${Number(coupon.minCartTotal).toLocaleString('en-IN')} worth to use this coupon.`,
    };

  let discount = 0;
  let freeShipping = false;
  switch (coupon.type) {
    case 'PERCENTAGE':
      discount = (subtotal * Number(coupon.value)) / 100;
      if (coupon.maxDiscount != null) discount = Math.min(discount, Number(coupon.maxDiscount));
      break;
    case 'FIXED':
      discount = Number(coupon.value);
      break;
    case 'FREE_SHIPPING':
      freeShipping = true;
      break;
    default:
      return { error: 'This coupon can’t be applied here.' };
  }
  discount = round2(Math.min(discount, subtotal));

  return {
    applied: { code: coupon.code, title: coupon.title, type: coupon.type, discount, freeShipping },
  };
}
