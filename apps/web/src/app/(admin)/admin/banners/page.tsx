import { prisma } from '@/lib/db';
import { Button } from '@/components/ui/button';
import { saveBanner, toggleBanner, deleteBanner } from '../actions';

export const dynamic = 'force-dynamic';

const field =
  'mt-1 block w-full border border-ivory-400 bg-white px-3 py-2 text-sm focus:border-maroon-600 focus:outline-none';
const labelCls = 'block text-xs font-medium text-ink-800';

/** Date → value a <input type="datetime-local"> accepts, in local time. */
function dtLocal(d: Date | null) {
  if (!d) return '';
  const off = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - off).toISOString().slice(0, 16);
}

function BannerForm({ banner }: { banner?: Awaited<ReturnType<typeof prisma.banner.findMany>>[number] }) {
  return (
    <form action={saveBanner} className="border border-ivory-300 bg-ivory-50 p-6">
      <h2 className="font-serif text-lg text-ink-900">{banner ? 'Edit banner' : 'New sale banner'}</h2>
      {banner && <input type="hidden" name="id" value={banner.id} />}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className={`${labelCls} sm:col-span-2`}>
          Message *
          <input name="title" required minLength={2} defaultValue={banner?.title ?? ''} placeholder="Festive Sale — up to 30% off" className={field} />
        </label>
        <label className={labelCls}>
          Sub-text
          <input name="subtitle" defaultValue={banner?.subtitle ?? ''} placeholder="Ends Sunday midnight" className={field} />
        </label>
        <label className={labelCls}>
          Call-to-action text
          <input name="cta" defaultValue={banner?.cta ?? ''} placeholder="Shop the sale" className={field} />
        </label>
        <label className={labelCls}>
          Link URL
          <input name="linkUrl" defaultValue={banner?.linkUrl ?? ''} placeholder="/collections/all" className={field} />
        </label>
        <label className={labelCls}>
          Starts
          <input name="startsAt" type="datetime-local" defaultValue={dtLocal(banner?.startsAt ?? null)} className={field} />
        </label>
        <label className={labelCls}>
          Ends
          <input name="endsAt" type="datetime-local" defaultValue={dtLocal(banner?.endsAt ?? null)} className={field} />
        </label>
      </div>
      <label className="mt-4 flex items-center gap-2 text-sm text-ink-800">
        <input name="active" type="checkbox" defaultChecked={banner ? banner.active : true} className="h-4 w-4" />
        Show this banner on the site
      </label>
      <div className="mt-5 flex gap-3">
        <Button type="submit" variant="primary" size="sm">{banner ? 'Save changes' : 'Create banner'}</Button>
        {banner && (
          <>
            <ToggleBtn id={banner.id} active={banner.active} />
            <DeleteBtn id={banner.id} />
          </>
        )}
      </div>
    </form>
  );
}

function ToggleBtn({ id, active }: { id: string; active: boolean }) {
  return (
    <form action={toggleBanner}>
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variant="ghost" size="sm">{active ? 'Disable' : 'Enable'}</Button>
    </form>
  );
}
function DeleteBtn({ id }: { id: string }) {
  return (
    <form action={deleteBanner}>
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variant="ghost" size="sm" className="text-red-600">Delete</Button>
    </form>
  );
}

export default async function AdminBannersPage() {
  const banners = await prisma.banner.findMany({
    where: { placement: 'promo_bar' },
    orderBy: { id: 'desc' },
  });
  const now = new Date();

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="font-display text-3xl text-maroon-600">Sale banner</h1>
        <p className="mt-1 text-sm text-ink-600">
          A highlighted bar across the top of the store. Shown when active and within its dates;
          otherwise shoppers see the default &ldquo;Free shipping across India&rdquo; line.
        </p>
      </div>

      <BannerForm />

      {banners.length > 0 && (
        <div className="space-y-6">
          <h2 className="font-display text-xl text-maroon-600">Existing banners</h2>
          {banners.map((b) => {
            const live =
              b.active &&
              (!b.startsAt || b.startsAt <= now) &&
              (!b.endsAt || b.endsAt >= now);
            return (
              <div key={b.id}>
                <p className="mb-1 text-xs uppercase tracking-wider text-ink-500">
                  {live ? '● Showing now' : b.active ? 'Scheduled / ended' : 'Disabled'}
                </p>
                <BannerForm banner={b} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
