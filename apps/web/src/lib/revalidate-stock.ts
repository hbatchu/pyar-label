import { revalidatePath } from 'next/cache';
import { prisma } from './db';

/**
 * Product pages are cached (ISR), so refresh the ones whose available stock
 * just changed — when checkout holds stock, or a failed payment releases it —
 * instead of waiting for the timed refresh. Never throws: a failed refresh
 * must not fail the order.
 */
export async function revalidateStock(input: { slugs?: string[]; variantIds?: string[] }) {
  try {
    const slugs = new Set(input.slugs ?? []);
    if (input.variantIds?.length) {
      const rows = await prisma.productVariant.findMany({
        where: { id: { in: input.variantIds } },
        select: { product: { select: { slug: true } } },
      });
      rows.forEach((r) => slugs.add(r.product.slug));
    }
    slugs.forEach((slug) => revalidatePath(`/product/${slug}`));
    if (slugs.size) revalidatePath('/'); // home shows "sold out" on cards
  } catch (err) {
    console.error('[revalidateStock] failed', err);
  }
}
