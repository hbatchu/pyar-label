/**
 * Assign a human code (AR001, KS001, …) to every product that has none.
 * Deterministic: within each garment-type prefix, numbers run in creation
 * order, so the same catalogue gets the same codes on any database.
 *
 *   npx tsx prisma/backfill-codes.ts
 */
import { config } from 'dotenv';
config({ path: '.env.local' });
config({ path: '.env' });

import { PrismaClient } from '@prisma/client';
import { prefixForHandle, formatCode } from '../src/lib/product-code';

const prisma = new PrismaClient();

async function main() {
  const products = await prisma.product.findMany({
    orderBy: { createdAt: 'asc' },
    include: { categories: { include: { category: true } } },
  });

  // Seed per-prefix counters from codes that already exist, so we never collide.
  const counters = new Map<string, number>();
  for (const p of products) {
    if (!p.code) continue;
    const m = /^([A-Za-z]+)(\d+)$/.exec(p.code);
    if (!m) continue;
    const [, prefix, num] = m;
    counters.set(prefix, Math.max(counters.get(prefix) ?? 0, Number(num)));
  }

  let assigned = 0;
  for (const p of products) {
    if (p.code) continue;
    const handle = p.categories[0]?.category.slug;
    const prefix = prefixForHandle(handle);
    const n = (counters.get(prefix) ?? 0) + 1;
    counters.set(prefix, n);
    const code = formatCode(prefix, n);
    await prisma.product.update({ where: { id: p.id }, data: { code } });
    assigned += 1;
    console.log(`${code}  ${p.title}`);
  }

  console.log(`\nAssigned ${assigned} code(s). ${products.length - assigned} already had one.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
