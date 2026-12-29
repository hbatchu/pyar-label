import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { cardInclude, toCards } from '@/lib/catalog';
import { isFlagEnabled } from '@/lib/flags';

/**
 * Hydrate product cards for a list of ids (used by the "recently viewed" strip,
 * whose ids live in the visitor's localStorage). Returns ACTIVE products only,
 * in the order requested. Empty array when the feature is off.
 */
export async function GET(req: Request) {
  if (!(await isFlagEnabled('recently_viewed'))) return NextResponse.json([]);

  const ids = (new URL(req.url).searchParams.get('ids') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 12);
  if (ids.length === 0) return NextResponse.json([]);

  const rows = await prisma.product.findMany({
    where: { id: { in: ids }, status: 'ACTIVE' },
    include: cardInclude,
  });
  const cards = await toCards(rows);
  const byId = new Map(cards.map((c) => [c.id, c]));
  const ordered = ids.map((id) => byId.get(id)).filter(Boolean);
  return NextResponse.json(ordered);
}
