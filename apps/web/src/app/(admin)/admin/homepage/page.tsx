import { prisma } from '@/lib/db';
import { Button } from '@/components/ui/button';
import { HeroEditor, type HeroBannerInit } from '@/components/admin/hero-editor';
import { ImageField } from '@/components/admin/image-field';
import { saveHomeCard, deleteHomeCard } from '../actions';
import { ensureHomeSectionDefaults } from '@/lib/home-sections';

export const dynamic = 'force-dynamic';

const field =
  'mt-1 block w-full border border-ivory-400 bg-white px-3 py-2 text-sm focus:border-maroon-600 focus:outline-none';
const labelCls = 'block text-xs font-medium text-ink-800';

type BannerRow = Awaited<ReturnType<typeof prisma.banner.findMany>>[number];

function HomeCardForm({
  placement,
  card,
  withText,
  nextSort = 0,
}: {
  placement: 'home_category' | 'home_slide';
  card?: BannerRow;
  withText?: boolean;
  nextSort?: number;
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
          <input name="sortOrder" type="number" min={0} max={9999} defaultValue={card?.sortOrder ?? nextSort} className={field} />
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
        <Button type="submit" variant="primary" size="sm">{card ? 'Save changes' : placement === 'home_slide' ? 'Add slide' : 'Add collection'}</Button>
        {card && (
          <Button type="submit" formNoValidate formAction={deleteHomeCard} variant="ghost" size="sm" className="text-red-600">
            Delete
          </Button>
        )}
      </div>
    </form>
  );
}

export default async function AdminHomepageBannerPage() {
  await ensureHomeSectionDefaults();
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
            The sliding banners above &ldquo;Shop by Collection&rdquo;. Edit any existing slide (change its photo,
            text or link and save), or add a new one below. They rotate automatically; lower sort numbers appear first.
            Untick &ldquo;Show on the home page&rdquo; to hide a slide without deleting it.
          </p>
        </div>
        {slides.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500">Current slides ({slides.length})</h3>
            {slides.map((s) => (
              <div key={s.id}>
                <p className="mb-1 text-xs uppercase tracking-wider text-ink-500">{s.active ? '● Showing' : 'Hidden'}</p>
                <HomeCardForm placement="home_slide" card={s} withText />
              </div>
            ))}
          </div>
        )}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500">Add a new slide</h3>
          <HomeCardForm placement="home_slide" withText nextSort={slides.reduce((m, s) => Math.max(m, s.sortOrder), -1) + 1} />
        </div>
      </section>

      <section className="space-y-6">
        <div>
          <h2 className="font-display text-2xl text-maroon-600">Shop by Collection</h2>
          <p className="mt-1 text-sm text-ink-600">
            The round collection tiles lower on the home page. Edit any existing tile, or add a new one below.
            Lower sort numbers appear first. Untick &ldquo;Show on the home page&rdquo; to hide a tile without deleting it.
          </p>
        </div>
        {categories.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500">Current collections ({categories.length})</h3>
            {categories.map((c) => (
              <div key={c.id}>
                <p className="mb-1 text-xs uppercase tracking-wider text-ink-500">{c.active ? '● Showing' : 'Hidden'}</p>
                <HomeCardForm placement="home_category" card={c} />
              </div>
            ))}
          </div>
        )}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500">Add a new collection</h3>
          <HomeCardForm placement="home_category" nextSort={categories.reduce((m, c) => Math.max(m, c.sortOrder), -1) + 1} />
        </div>
      </section>
    </div>
  );
}
