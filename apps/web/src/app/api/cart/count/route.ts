import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getCart } from '@/lib/cart';

export const dynamic = 'force-dynamic';

/**
 * Number of items in the visitor's bag, for the header badge. Fetched by the
 * browser so the shop layout doesn't read cookies — which lets the home and
 * product pages be cached at the CDN. Visitors with no cart cookie and no
 * session (most first-time visitors and all crawlers) never touch the database.
 */
export async function GET() {
  const hasCartCookie = Boolean(cookies().get('pyar_cart')?.value);
  const session = await getServerSession(authOptions); // JWT — no DB lookup
  const userId = session?.user?.id;
  if (!hasCartCookie && !userId) return json(0);

  const cart = await getCart(userId);
  return json(cart.lines.reduce((s, l) => s + l.quantity, 0));
}

function json(count: number) {
  return NextResponse.json({ count }, { headers: { 'Cache-Control': 'private, no-store' } });
}
