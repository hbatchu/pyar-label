import { prisma } from '@/lib/db';
import { Button } from '@/components/ui/button';
import { HeroEditor, type HeroBannerInit } from '@/components/admin/hero-editor';
import { ImageField } from '@/components/admin/image-field';
import { saveHomeCard, deleteHomeCard } from '../actions';

export const dynamic = 'force-dynamic';

const field =
  'mt-1 block w-full border border-ivory-400 bg-white px-3 py-2 text-sm focus:border-maroon-600 focus:outline-none';
const labelCls = 'block text-xs font-medium text-ink-800';

type BannerRow = Awaited<ReturnType<typeof prisma.banner.findMany>>[number];

function HomeCardForm({
  placement,
  card,
  withText,
}: {
  placement: 'home_category' | 'home_slide';
  card?: BannerRow;
  withText?: boolean;
}) {
  return (
    <form action={saveHomeCard} className="border border-ivory-300 bg-ivory-50 p-5">
      <input type="hidden" name="placement" value={placement} />
      {card && <input type="hidden" name="id" value={card.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelCls}>
          Title *
          <input name="title" required maxLength={120} defaultValue={card?.title ?? ''} placeholder="Kurta Sets" className={field} />
        </label>
        <label className={labelCls}>
          Link URL *
          <input name="linkUrl" required maxLength={300} defaultValue={card?.linkUrl ?? ''} placeholder="/collections/kurta-sets" className={field} />
        </label>
        {withText && (
          <>
            <label className={labelCls}>
              Subtitle
              <input name="subtitle" maxLength={160} defaultValue={card?.subtitle ?? ''} placeholder="Festive & handcrafted" className={field} />
            </label>
            <label className={labelCls}>
              Button text
              <input name="cta" maxLength={60} defaultValue={card?.cta ?? ''} placeholder="Shop Kurta Sets" className={field} />
            </label>
          </>
        )}
        <label className={labelCls}>
          Sort order
          <input name="sortOrder" type="number" min={0} max={9999} defaultValue={card?.sortOrder ?? 0} className={field} />
        </label>
        <div className="sm:col-span-2">
          <span className={labelCls}>Image *</span>
          <div className="mt-1">
            <ImageField name="imageUrl" defaultUrl={card?.imageUrl ?? null} label="Upload image" />
          </div>
        </div>
      </div>
      <label className="mt-4 flex items-center gap-2 text-sm text-ink-800">
        <input name="active" type="checkbox" defaultChecked={card ? card.active : true} className="h-4 w-4" />
        Show on the home page
      </label>
      <div className="mt-4 flex gap-3">
        <Button type="submit" variant="primary" size="sm">{card ? 'Save changes' : 'Add'}</Button>
        {card && <DeleteBtn id={card.id} />}
      </div>
    </form>
  );
}

function DeleteBtn({ id }: { id: string }) {
  return (
    <form action={deleteHomeCard}>
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variant="ghost" size="sm" className="text-red-600">Delete</Button>
    </form>
  );
}

export default async function AdminHomepageBannerPage() {
  const [banner, slides, categories] = await Promise.all([
    prisma.banner.findFirst({ where: { placement: 'home_hero' } }),
    prisma.banner.findMany({ where: { placement: 'home_slide' }, orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] }),
    prisma.banner.findMany({ where: { placement: 'home_category' }, orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] }),
  ]);

  const init: HeroBannerInit | null = banner
    ? {
        imageUrl: banner.imageUrl,
        title: banner.title,
        subtitle: banner.subtitle,
        cta: banner.cta,
        linkUrl: banner.linkUrl,
        focalX: banner.focalX,
        focalY: banner.focalY,
        scale: banner.scale,
        active: banner.active,
      }
    : null;

  return (
    <div className="max-w-5xl space-y-12">
      <section className="space-y-6">
        <div>
          <h1 className="font-display text-3xl text-maroon-600">Home banner</h1>
          <p className="mt-1 text-sm text-ink-600">
            The main photo at the top of the home page. Upload a new image, drag it to reposition and zoom to
            refit it into the banner frame, then save. The preview on the right is exactly what shoppers see.
          </p>
        </div>
        <HeroEditor init={init} />
      </section>

      <section className="space-y-6">
        <div>
          <h2 className="font-display text-2xl text-maroon-600">Carousel slides</h2>
          <p className="mt-1 text-sm text-ink-600">
            The sliding banners above &ldquo;Shop by Collection&rdquo;. Add as many as you like; they rotate
            automatically. Lower sort numbers appear first. If none are set, the default slides are shown.
          </p>
        </div>
        <HomeCardForm placement="home_slide" withText />
        {slides.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500">Existing slides</h3>
            {slides.map((s) => (
              <HomeCardForm key={s.id} placement="home_slide" card={s} withText />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-6">
        <div>
          <h2 className="font-display text-2xl text-maroon-600">Shop by Collection</h2>
          <p className="mt-1 text-sm text-ink-600">
            The round category tiles lower on the home page. Add, edit, reorder or remove them. If none are
            set, the default tiles are shown.
          </p>
        </div>
        <HomeCardForm placement="home_category" />
        {categories.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500">Existing categories</h3>
            {categories.map((c) => (
              <HomeCardForm key={c.id} placement="home_category" card={c} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
