import { prisma } from './db';
import {
  buildProductDoc,
  configureIndex,
  deleteDoc,
  indexInclude,
  searchEnabled,
  upsertDocs,
} from './search';

/** Rebuild the whole products index. Returns the number of documents indexed. */
export async function reindexAll(): Promise<number> {
  if (!searchEnabled()) return 0;
  await configureIndex();
  const rows = await prisma.product.findMany({ where: { status: 'ACTIVE' }, include: indexInclude });
  await upsertDocs(rows.map(buildProductDoc));
  return rows.length;
}

/** Re-index a single product (or remove it if no longer active). */
export async function reindexProduct(id: string): Promise<void> {
  if (!searchEnabled()) return;
  const row = await prisma.product.findUnique({ where: { id }, include: indexInclude });
  if (!row || row.status !== 'ACTIVE') {
    await deleteDoc(id);
    return;
  }
  await upsertDocs([buildProductDoc(row)]);
}

/** Fire-and-forget index update — never blocks or fails the caller. */
export function reindexProductSafe(id: string): void {
  if (!searchEnabled()) return;
  void reindexProduct(id).catch((e) => console.error('[search] reindex failed', id, e));
}
