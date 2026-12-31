import { prisma } from '@/lib/db';
import { HeroEditor, type HeroBannerInit } from '@/components/admin/hero-editor';

export const dynamic = 'force-dynamic';

export default async function AdminHomepageBannerPage() {
  const banner = await prisma.banner.findFirst({ where: { placement: 'home_hero' } });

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
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="font-display text-3xl text-maroon-600">Home banner</h1>
        <p className="mt-1 text-sm text-ink-600">
          The main photo at the top of the home page. Upload a new image, drag it to reposition and zoom to
          refit it into the banner frame, then save. The preview on the right is exactly what shoppers see.
        </p>
      </div>

      <HeroEditor init={init} />
    </div>
  );
}
