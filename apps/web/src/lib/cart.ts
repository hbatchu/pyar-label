import { cookies } from 'next/headers';
import crypto from 'node:crypto';
import { prisma } from './db';
import type { Cart, CartLine, ProductVariant, Product, ProductMedia } from '@prisma/client';

const CART_COOKIE = 'pyar_cart';
const CART_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30d

export type CartWithLines = Cart & {
  lines: (CartLine & {
    variant: ProductVariant & { product: Product & { media: ProductMedia[] } };
  })[];
};

const CART_INCLUDE = {
  lines: {
    include: {
      variant: { include: { product: { include: { media: { take: 1, orderBy: { position: 'asc' as const } } } } } },
    },
    orderBy: { addedAt: 'desc' as const },
  },
};

/**
 * Read-only cart lookup — safe to call from server components (no cookie mutation).
 * Returns an empty synthetic cart if none exists yet.
 */
export async function getCart(userId?: string): Promise<CartWithLines> {
  const token = cookies().get(CART_COOKIE)?.value;
  if (token) {
    const existing = await prisma.cart.findUnique({ where: { token }, include: CART_INCLUDE });
    if (existing) return existing;
  }
  if (userId) {
    const userCart = await prisma.cart.findFirst({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      include: CART_INCLUDE,
    });
    if (userCart) return userCart;
  }
  return emptyCart();
}

/**
 * Create-if-needed cart — mutates the cart cookie, so only call from
 * Route Handlers or Server Actions (not server components).
 */
export async function getOrCreateCart(userId?: string): Promise<CartWithLines> {
  const jar = cookies();
  let token = jar.get(CART_COOKIE)?.value;

  if (token) {
    const existing = await prisma.cart.findUnique({ where: { token }, include: CART_INCLUDE });
    if (existing) {
      if (userId && !existing.userId) {
        return prisma.cart.update({ where: { id: existing.id }, data: { userId }, include: CART_INCLUDE });
      }
      return existing;
    }
  }

  token = crypto.randomBytes(24).toString('base64url');
  const cart = await prisma.cart.create({
    data: { token, userId, expiresAt: new Date(Date.now() + CART_COOKIE_MAX_AGE * 1000) },
    include: CART_INCLUDE,
  });
  jar.set(CART_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: CART_COOKIE_MAX_AGE,
    path: '/',
  });
  return cart;
}

function emptyCart(): CartWithLines {
  const now = new Date();
  return {
    id: '',
    userId: null,
    token: '',
    currency: 'INR',
    couponCode: null,
    notes: null,
    createdAt: now,
    updatedAt: now,
    expiresAt: null,
    lines: [],
  };
}

export interface CartTotals {
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  grandTotal: number;
  itemCount: number;
}

export const DEFAULT_GST_RATE = 5;

/** GST already contained in a tax-inclusive amount. */
export const includedGst = (amount: number, rate: number) => round2((amount * rate) / (100 + rate));

/** Listed prices include GST and delivery, so the customer pays exactly what the product page shows. */
export function computeTotals(
  cart: CartWithLines,
  opts: { couponDiscount?: number; pointsDiscount?: number } = {},
): CartTotals {
  const subtotal = cart.lines.reduce((s, l) => s + Number(l.unitPrice) * l.quantity, 0);
  const itemCount = cart.lines.reduce((s, l) => s + l.quantity, 0);
  const discount = Math.min((opts.couponDiscount ?? 0) + (opts.pointsDiscount ?? 0), subtotal);
  const payable = subtotal - discount;

  const tax = cart.lines.reduce((s, l) => {
    const lineShare = subtotal > 0 ? (Number(l.unitPrice) * l.quantity) / subtotal : 0;
    return s + includedGst(payable * lineShare, Number(l.variant.product.gstRate ?? DEFAULT_GST_RATE));
  }, 0);

  return {
    subtotal: round2(subtotal),
    discount: round2(discount),
    shipping: 0,
    tax: round2(tax),
    grandTotal: round2(payable),
    itemCount,
  };
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}
