import { config } from 'dotenv';
config({ path: '.env.local' });
config({ path: '.env' });

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { prefixForHandle, formatCode } from '../src/lib/product-code';

const prisma = new PrismaClient();

const COLLECTIONS = [
  { handle: 'new-arrivals', title: 'New Arrivals', description: 'The latest pieces from PYAR.' },
  { handle: 'kurta-sets', title: 'Kurta Sets', description: 'Three-piece sets with kurta, bottoms and dupatta.' },
  { handle: 'dresses', title: 'Dresses', description: 'Easy frocks and dresses in breathable fabrics.' },
  { handle: 'co-ord-sets', title: 'Co-Ord Sets', description: 'Matching sets, made to be worn together.' },
  { handle: 'anarkalis', title: 'Anarkalis', description: 'Gathered, flowing silhouettes.' },
  { handle: 'sarees', title: 'Sarees', description: 'Six yards, the PYAR way.' },
  { handle: 'lehengas', title: 'Lehengas', description: 'Full skirts and fine work.' },
  { handle: 'all', title: 'All Products', description: 'Everything from PYAR.' },
];

const STD = ['M', 'L', 'XL', 'XXL'];

interface SeedProduct {
  slug: string; image: string; images: number; title: string; subtitle: string; description: string;
  fabric?: string; work?: string; color: string; price: number; sizes?: string[];
  collections: string[]; video: string; views: number; featured?: boolean;
}

// Titles, prices and fabrics follow the PYAR YouTube Shorts. "price TBC" marks pieces whose video gives no price.
const PRODUCTS: SeedProduct[] = [
  { slug: 'fuchsia-bloom-kurta-set', image: 'fuchsia-bloom', images: 2, title: 'Fuchsia Bloom Kurta Set', subtitle: 'Mul chanderi, three-piece', color: 'Fuchsia pink', fabric: 'Mul chanderi', work: 'Embroidered yoke and cuffs', price: 1199, collections: ['kurta-sets', 'anarkalis'], video: 'PZZS6cv0LeA', views: 1000, featured: true,
    description: 'Two tones of pink meet in a gathered mul chanderi kurta with a floral embroidered yoke and matching cuffs. The set comes with bottoms and a dupatta.' },
  { slug: 'gingham-cotton-frock', image: 'gingham-frock', images: 3, title: 'Gingham Cotton Frock', subtitle: 'Pure cotton, with pocket', color: 'Teal green', fabric: 'Pure cotton', work: 'Woven floral motifs', price: 1000, sizes: ['L', 'XL', 'XXL'], collections: ['dresses'], video: 'IZ6nXX9PLoo', views: 1100, featured: true,
    description: 'A teal gingham frock in pure cotton, scattered with floral motifs and finished with a tiered hem. It has a pocket too.' },
  { slug: 'turquoise-zari-a-line-set', image: 'turquoise-zari', images: 3, title: 'Turquoise A-Line Kurta Set', subtitle: 'Mul chanderi, three-piece', color: 'Turquoise', fabric: 'Mul chanderi', work: 'Embellished neckline and sleeves', price: 1490, collections: ['kurta-sets'], video: 'YoZwyLh9qIc', views: 913, featured: true,
    description: 'An A-line kurta in turquoise mul chanderi with detailed embellishment at the neckline and sleeves. Comes with bottoms and a scallop-edged dupatta.' },
  { slug: 'rose-pink-anarkali', image: 'rose-pink', images: 2, title: 'Rose Pink Anarkali', subtitle: 'Mul chanderi', color: 'Rose pink', fabric: 'Mul chanderi', work: 'Embroidered yoke panel', price: 1500, collections: ['anarkalis'], video: 'V_3S-s37Z3I', views: 711, featured: true,
    description: 'Soft rose pink mul chanderi, gathered under an embroidered yoke panel for an easy, floaty flare.' },
  { slug: 'methi-green-anarkali', image: 'methi-green', images: 2, title: 'Methi Green Anarkali', subtitle: 'Mul chanderi', color: 'Methi green', fabric: 'Mul chanderi', work: 'Embroidered yoke and sleeves', price: 1300, collections: ['anarkalis'], video: 'V_3S-s37Z3I', views: 711,
    description: 'A warm methi green with tonal embroidery across the yoke and sleeves, falling into soft gathers.' },
  { slug: 'pichwai-pattu-set', image: 'pichwai-pattu', images: 2, title: 'Black & Rust Pichwai Pattu Set', subtitle: 'With contrast dupatta', color: 'Black and rust orange', fabric: 'Pattu', work: 'Pichwai weaving', price: 1200, collections: ['kurta-sets'], video: '7Ic2N9lgAd0', views: 661, featured: true,
    description: 'Woven pichwai motifs on black pattu, worn with a rust orange dupatta and its broad patterned border.' },
  { slug: 'noir-blossom-kurta-set', image: 'noir-blossom', images: 3, title: 'Noir Blossom Kurta Set', subtitle: 'Three-piece', color: 'Black', work: 'Floral embroidered motifs', price: 1690, collections: ['kurta-sets', 'anarkalis'], video: 'PlfRqz_OGXs', views: 507, featured: true,
    description: 'Tiny embroidered blooms over black, with a piped square neckline and a gathered skirt. Comes with bottoms and a dupatta.' },
  { slug: 'pearl-grey-salsa-set', image: 'pearl-grey', images: 2, title: 'Pearl Grey Salsa Kurta', subtitle: 'Salsa fabric', color: 'Pearl grey', fabric: 'Salsa', work: 'Beaded deer motif', price: 1790, collections: ['kurta-sets'], video: 'vaRbNvVwZUk', views: 422, // price TBC
    description: 'Pearl grey Salsa fabric with a pair of hand-set deer motifs and a beaded neckline.' },
  { slug: 'orange-meets-pink-set', image: 'orange-meets-pink', images: 1, title: 'Orange Meets Pink Kurta Set', subtitle: 'Three-piece', color: 'Pink and orange', work: 'Embroidered floral panel', price: 1650, collections: ['kurta-sets'], video: 'cy27Aczjl4M', views: 267, // price TBC
    description: 'Deep pink and bright orange, joined by a flowering embroidered panel and borders down each side.' },
  { slug: 'chocolate-mirror-work-kurta', image: 'chocolate-mirror', images: 1, title: 'Chocolate Mirror Work Kurta', subtitle: 'Mirror and thread work', color: 'Chocolate', work: 'Mirror and thread work', price: 1750, collections: ['kurta-sets'], video: 'cy27Aczjl4M', views: 267, // price TBC
    description: 'Rounds of mirror and coloured thread work cover the yoke of this chocolate brown kurta.' },
  { slug: 'forest-green-kurta-set', image: 'forest-green', images: 1, title: 'Forest Green Kurta Set', subtitle: 'With olive dupatta', color: 'Forest green', work: 'Embroidered neckline', price: 1850, collections: ['kurta-sets'], video: 'cy27Aczjl4M', views: 267, // price TBC
    description: 'Dark forest green with a richly worked neckline, paired with a soft olive dupatta bordered in gold tones.' },
  { slug: 'coral-sunset-kurta-set', image: 'coral-sunset', images: 2, title: 'Coral Sunset Kurta Set', subtitle: 'Three-piece', color: 'Coral and pink', work: 'Embroidered yoke', price: 1350, collections: ['kurta-sets'], video: 'nK_EMYjhNY8', views: 151,
    description: 'Hot pink melts into coral orange. An embroidered yoke, matching bottoms and a two-tone dupatta complete the set.' },
  { slug: 'midnight-floral-tiered-frock', image: 'floral-tier-frock', images: 1, title: 'Midnight Floral Tiered Frock', subtitle: 'Printed, tiered', color: 'Black floral', work: 'All-over floral print', price: 1199, collections: ['dresses'], video: 'ZHlMPIENZVU', views: 130, // price TBC
    description: 'Mixed floral prints stacked in generous tiers, with a full sweep at the hem.' },
  { slug: 'cobalt-peacock-kurta-set', image: 'cobalt-peacock', images: 3, title: 'Cobalt Peacock Kurta Set', subtitle: 'Mul chanderi, three-piece', color: 'Cobalt blue', fabric: 'Mul chanderi', work: 'Peacock embroidery', price: 1690, collections: ['kurta-sets', 'anarkalis'], video: 'cH-A5BnuXhI', views: 90, featured: true,
    description: 'A peacock story in every thread. Bright cobalt mul chanderi with an embroidered yoke, matching bottoms and an edged dupatta.' },
  { slug: 'coffee-rose-kurta-set', image: 'coffee-rose', images: 3, title: 'Coffee Rose Kurta Set', subtitle: 'Three-piece', color: 'Coffee brown', work: 'Rose embroidery', price: 1590, collections: ['kurta-sets'], video: 'nkEioeUpADw', views: 9, featured: true,
    description: 'Oversized pink roses climb across coffee brown. Comes with bottoms and a matching dupatta.' },
];

// Preview-only reviews: flagged isSample, hidden in production and excluded from search-engine markup.
const SAMPLE_REVIEWS = [
  { rating: 5, title: 'Lovely fabric', body: 'Sample review. Soft, light and comfortable all day.' },
  { rating: 4, title: 'Beautiful colour', body: 'Sample review. The shade matches the photos well.' },
  { rating: 5, title: 'Great fit', body: 'Sample review. True to size with a neat finish.' },
  { rating: 4, title: 'Nice work', body: 'Sample review. The detailing looks even better in person.' },
];

async function main() {
  const email = process.env.ADMIN_SEED_EMAIL ?? 'admin@pyarethniclabel.in';
  const password = process.env.ADMIN_SEED_PASSWORD;
  if (!password) throw new Error('Set ADMIN_SEED_PASSWORD before seeding');
  await prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, name: 'Pyar Admin', role: 'SUPERADMIN', passwordHash: await bcrypt.hash(password, 12), emailVerified: new Date() },
  });

  const location = await prisma.location.upsert({
    where: { code: 'MAIN' }, update: {}, create: { code: 'MAIN', name: 'PYAR stock room' },
  });

  const collectionIds = new Map<string, string>();
  for (const [i, c] of COLLECTIONS.entries()) {
    const row = await prisma.collection.upsert({ where: { handle: c.handle }, create: { ...c, sortOrder: i }, update: { ...c, sortOrder: i } });
    collectionIds.set(c.handle, row.id);
  }
  const categoryIds = new Map<string, string>();
  for (const c of COLLECTIONS.filter((c) => !['new-arrivals', 'all'].includes(c.handle))) {
    const row = await prisma.category.upsert({ where: { slug: c.handle }, create: { slug: c.handle, name: c.title }, update: {} });
    categoryIds.set(c.handle, row.id);
  }

  const codeCounters = new Map<string, number>();
  for (const [index, p] of PRODUCTS.entries()) {
    const prefix = prefixForHandle(p.collections[0]);
    const n = (codeCounters.get(prefix) ?? 0) + 1;
    codeCounters.set(prefix, n);
    const code = formatCode(prefix, n);

    const exists = await prisma.product.findUnique({ where: { slug: p.slug } });
    if (exists) continue; // never overwrite edits made in admin

    await prisma.product.create({
      data: {
        slug: p.slug, code, title: p.title, subtitle: p.subtitle, description: p.description,
        fabric: p.fabric, workType: p.work, basePrice: p.price, status: 'ACTIVE', featured: p.featured ?? false,
        youtubeId: p.video, youtubeViews: p.views, publishedAt: new Date(Date.now() - index * 60_000),
        media: { create: Array.from({ length: p.images }, (_, i) => ({ url: `/images/products/${p.image}-${i + 1}.jpg`, altText: `${p.title} in ${p.color.toLowerCase()}, view ${i + 1}`, position: i, width: 900, height: 1200 })) },
        categories: { create: [{ categoryId: categoryIds.get(p.collections[0])! }] },
        collections: { create: [...p.collections, 'new-arrivals', 'all'].map((h) => ({ collectionId: collectionIds.get(h)! })) },
        variants: {
          create: (p.sizes ?? STD).map((size, i) => ({
            sku: `PYAR-${p.image.toUpperCase()}-${size}`, title: size, size, color: p.color, price: p.price, position: i,
            inventoryItems: { create: { locationId: location.id, quantity: 6 } },
          })),
        },
        reviews: {
          create: Array.from({ length: 2 + (index % 3) }, (_, i) => ({
            ...SAMPLE_REVIEWS[(index + i) % SAMPLE_REVIEWS.length], authorName: 'Sample customer', isSample: true, approved: true,
          })),
        },
      },
    });
  }
  console.log(`Seeded ${PRODUCTS.length} products. Admin: ${email}`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
