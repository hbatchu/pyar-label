import { prisma } from './db';

export const HOME_SLIDE = 'home_slide';
export const HOME_CATEGORY = 'home_category';

/** The store's original carousel slides — seeded once so admins can edit them. */
const DEFAULT_SLIDES = [
  { title: 'Dresses', subtitle: 'Easy, everyday elegance', cta: 'Shop Dresses', linkUrl: '/collections/dresses', imageUrl: '/images/products/gingham-frock-1.jpg' },
  { title: 'Kurta Sets', subtitle: 'Festive & handcrafted', cta: 'Shop Kurta Sets', linkUrl: '/collections/kurta-sets', imageUrl: '/images/products/turquoise-zari-1.jpg' },
  { title: 'Anarkalis', subtitle: 'Grace in every flare', cta: 'Shop Anarkalis', linkUrl: '/collections/anarkalis', imageUrl: '/images/products/rose-pink-1.jpg' },
];

/** The store's original "Shop by Collection" tiles — seeded once so admins can edit them. */
const DEFAULT_CATEGORIES = [
  { title: 'Kurta Sets', linkUrl: '/collections/kurta-sets', imageUrl: '/images/products/turquoise-zari-1.jpg' },
  { title: 'Anarkalis', linkUrl: '/collections/anarkalis', imageUrl: '/images/products/rose-pink-1.jpg' },
  { title: 'Dresses', linkUrl: '/collections/dresses', imageUrl: '/images/products/gingham-frock-1.jpg' },
];

// One-time marker. FeatureFlag.key is unique, so it doubles as a lock: only the
// first request can create it, and unknown keys are ignored by the flag system.
const SEED_MARKER = 'home_sections_seeded';

/**
 * Make the original slides and collection tiles real, editable rows (once).
 * Runs before any read of the home sections. Items an admin already added are
 * kept and moved after the originals. After this runs, deleting an item really
 * deletes it — originals are never re-created.
 */
export async function ensureHomeSectionDefaults(): Promise<void> {
  try {
    const seeded = await prisma.featureFlag.findUnique({ where: { key: SEED_MARKER }, select: { key: true } });
    if (seeded) return;
    await prisma.$transaction([
      // Creating the marker fails if another request already seeded → whole batch rolls back.
      prisma.featureFlag.create({ data: { key: SEED_MARKER, enabled: true } }),
      prisma.banner.updateMany({
        where: { placement: { in: [HOME_SLIDE, HOME_CATEGORY] } },
        data: { sortOrder: { increment: 10 } },
      }),
      prisma.banner.createMany({
        data: [
          ...DEFAULT_SLIDES.map((s, i) => ({ ...s, placement: HOME_SLIDE, sortOrder: i, active: true })),
          ...DEFAULT_CATEGORIES.map((c, i) => ({ ...c, placement: HOME_CATEGORY, sortOrder: i, active: true })),
        ],
      }),
    ]);
  } catch (err) {
    // A concurrent request seeded first (unique violation) — or the DB hiccuped; never break the page.
    if (!(err instanceof Error && 'code' in err && (err as { code?: string }).code === 'P2002')) {
      console.error('[home-sections] could not seed defaults', err);
    }
  }
}
