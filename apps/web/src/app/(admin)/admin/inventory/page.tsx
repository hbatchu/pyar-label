import Link from 'next/link';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function AdminInventoryPage() {
  const items = await prisma.inventoryItem.findMany({
    include: {
      variant: { include: { product: true } },
      location: true,
    },
    orderBy: [{ quantity: 'asc' }, { updatedAt: 'desc' }],
    take: 200,
  });

  return (
    <div>
      <h1 className="font-display text-3xl text-maroon-600">Inventory</h1>
      <p className="mt-1 text-sm text-ink-500">Sorted by lowest stock — attend to red rows first.</p>

      <div className="mt-6 overflow-x-auto border border-ivory-300 bg-ivory-50">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-ivory-200 text-left text-xs uppercase tracking-wider text-ink-700">
            <tr>
              <th className="px-4 py-3">Product · Variant</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Location</th>
              <th className="px-4 py-3 text-right">On hand</th>
              <th className="px-4 py-3 text-right">Reserved</th>
              <th className="px-4 py-3 text-right">Available</th>
              <th className="px-4 py-3 text-right">Reorder at</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ivory-300">
            {items.map((i) => {
              const available = Math.max(0, i.quantity - i.reserved);
              const low = available <= i.reorderPoint;
              return (
                <tr key={i.id} className={low ? 'bg-red-50/40' : ''}>
                  <td className="px-4 py-3">
                    <Link href={`/admin/products/${i.variant.productId}`} className="text-maroon-600 hover:underline">
                      {i.variant.product.title}
                    </Link>
                    <div className="text-xs text-ink-500">{i.variant.title}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">{i.variant.sku}</td>
                  <td className="px-4 py-3 text-xs">{i.location.code}</td>
                  <td className="px-4 py-3 text-right">{i.quantity}</td>
                  <td className="px-4 py-3 text-right">{i.reserved}</td>
                  <td className={`px-4 py-3 text-right font-semibold ${low ? 'text-red-600' : ''}`}>{available}</td>
                  <td className="px-4 py-3 text-right text-xs text-ink-700">{i.reorderPoint}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
