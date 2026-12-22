/**
 * Rebuild the Meilisearch products index from Postgres.
 * Usage: npm run search:index   (needs MEILISEARCH_HOST + DATABASE_URL)
 */
import { config } from 'dotenv';
config({ path: '.env.local' });
config({ path: '.env' });

import { PrismaClient } from '@prisma/client';
import { buildProductDoc, configureIndex, indexInclude, searchEnabled, upsertDocs } from '../src/lib/search';

const prisma = new PrismaClient();

async function main() {
  if (!searchEnabled()) {
    console.log('MEILISEARCH_HOST not set — nothing to index. Set it to enable search.');
    return;
  }
  console.log('Configuring index…');
  await configureIndex();

  const rows = await prisma.product.findMany({ where: { status: 'ACTIVE' }, include: indexInclude });
  await upsertDocs(rows.map(buildProductDoc));
  console.log(`Indexed ${rows.length} products into Meilisearch.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
