import { prisma } from '@/lib/db';
import { formatInr, formatDate } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { saveCoupon, toggleCoupon, deleteCoupon } from '../actions';

export const dynamic = 'force-dynamic';

const field =
  'mt-1 block w-full border border-ivory-400 bg-white px-3 py-2 text-sm focus:border-maroon-600 focus:outline-none';
const labelCls = 'block text-xs font-medium text-ink-800';

function describe(c: { type: string; value: unknown; maxDiscount: unknown }) {
  if (c.type === 'FREE_SHIPPING') return 'Free shipping';
  if (c.type === 'PERCENTAGE')
    return `${Number(c.value)}% off${c.maxDiscount ? ` (max ${formatInr(Number(c.maxDiscount))})` : ''}`;
  if (c.type === 'FIXED') return `${formatInr(Number(c.value))} off`;
  return c.type;
}

export default async function AdminCouponsPage() {
  const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });

  return (
    <div className="max-w-5xl">
      <h1 className="font-display text-3xl text-maroon-600">Coupons &amp; deals</h1>
      <p className="mt-1 text-sm text-ink-600">
        Codes shoppers can apply in their bag. Re-submit an existing code to edit it.
      </p>

      {/* Create / edit */}
      <form action={saveCoupon} className="mt-8 border border-ivory-300 bg-ivory-50 p-6">
        <h2 className="font-serif text-lg text-ink-900">Create a coupon</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className={labelCls}>
            Code *
            <input name="code" required minLength={3} maxLength={32} placeholder="FESTIVE20" className={`${field} uppercase`} />
          </label>
          <label className={labelCls}>
            Label
            <input name="title" maxLength={120} placeholder="Festive sale" className={field} />
          </label>
          <label className={labelCls}>
            Type *
            <select name="type" defaultValue="PERCENTAGE" className={field}>
              <option value="PERCENTAGE">% off</option>
              <option value="FIXED">₹ off</option>
              <option value="FREE_SHIPPING">Free shipping</option>
            </select>
          </label>
          <label className={labelCls}>
            Value (% or ₹)
            <input name="value" type="number" min="0" step="1" defaultValue={0} className={field} />
          </label>
          <label className={labelCls}>
            Min cart total (₹)
            <input name="minCartTotal" type="number" min="0" step="1" placeholder="Optional" className={field} />
          </label>
          <label className={labelCls}>
            Max discount (₹)
            <input name="maxDiscount" type="number" min="0" step="1" placeholder="Optional cap for %" className={field} />
          </label>
          <label className={labelCls}>
            Usage limit
            <input name="usageLimit" type="number" min="1" step="1" placeholder="Unlimited" className={field} />
          </label>
          <label className={labelCls}>
            Uses per customer
            <input name="perUserLimit" type="number" min="1" step="1" placeholder="Unlimited" className={field} />
          </label>
          <label className={labelCls}>
            Starts
            <input name="startsAt" type="datetime-local" className={field} />
          </label>
          <label className={labelCls}>
            Ends
            <input name="endsAt" type="datetime-local" className={field} />
          </label>
        </div>
        <label className="mt-4 flex items-center gap-2 text-sm text-ink-800">
          <input name="active" type="checkbox" defaultChecked className="h-4 w-4" />
          Active
        </label>
        <div className="mt-5">
          <Button type="submit" variant="primary" size="sm">Save coupon</Button>
        </div>
      </form>

      {/* List */}
      <div className="mt-8 overflow-x-auto border border-ivory-300 bg-ivory-50">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-ivory-200 text-left text-xs uppercase tracking-wider text-ink-700">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Deal</th>
              <th className="px-4 py-3">Conditions</th>
              <th className="px-4 py-3">Used</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-ivory-300">
            {coupons.map((c) => (
              <tr key={c.id} className="hover:bg-ivory-100">
                <td className="px-4 py-3 font-mono font-semibold text-maroon-600">{c.code}</td>
                <td className="px-4 py-3">
                  {describe(c)}
                  {c.title && <div className="text-xs text-ink-500">{c.title}</div>}
                </td>
                <td className="px-4 py-3 text-xs text-ink-600">
                  {c.minCartTotal ? <div>Min {formatInr(Number(c.minCartTotal))}</div> : null}
                  {c.startsAt ? <div>From {formatDate(c.startsAt)}</div> : null}
                  {c.endsAt ? <div>Till {formatDate(c.endsAt)}</div> : null}
                  {!c.minCartTotal && !c.startsAt && !c.endsAt ? '—' : null}
                </td>
                <td className="px-4 py-3 text-xs">
                  {c.usageCount}
                  {c.usageLimit ? ` / ${c.usageLimit}` : ''}
                  {c.perUserLimit ? <div className="text-ink-500">{c.perUserLimit}× per customer</div> : null}
                </td>
                <td className="px-4 py-3">
                  <span className={c.active ? 'text-green-700' : 'text-ink-500'}>
                    {c.active ? 'Active' : 'Off'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-3">
                    <form action={toggleCoupon}>
                      <input type="hidden" name="id" value={c.id} />
                      <button className="text-xs text-maroon-600 hover:underline">
                        {c.active ? 'Disable' : 'Enable'}
                      </button>
                    </form>
                    <form action={deleteCoupon}>
                      <input type="hidden" name="id" value={c.id} />
                      <button className="text-xs text-red-600 hover:underline">Delete</button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {coupons.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-ink-500">
                  No coupons yet. Create one above.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
