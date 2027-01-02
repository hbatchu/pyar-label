'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { slugify } from '@/lib/format';
import { DRESS_TYPES } from '@/lib/brand';
import { prefixForHandle, formatCode, codeNumber } from '@/lib/product-code';
import { reindexProductSafe } from '@/lib/search-sync';
import { notifyPriceDrop, notifyBackInStock } from '@/lib/wishlist-alerts';
import { FLAGS, getFlags, type FlagKey } from '@/lib/flags';

/** Next free human code (AR001, KS002, …) for a garment type. */
async function nextProductCode(handle: string): Promise<string> {
  const prefix = prefixForHandle(handle);
  const existing = await prisma.product.findMany({
    where: { code: { startsWith: prefix } },
    select: { code: true },
  });
  const max = existing.reduce((m, p) => Math.max(m, codeNumber(p.code, prefix) ?? 0), 0);
  return formatCode(prefix, max + 1);
}

async function requireStaff() {
  const session = await getServerSession(authOptions);
  if (!session?.user || !['ADMIN', 'SUPERADMIN', 'STAFF'].includes(session.user.role)) throw new Error('Not allowed');
}

const productSchema = z.object({
  id: z.string().cuid(),
  price: z.coerce.number().int().positive().max(1_000_000),
  offlineUnitsSold: z.coerce.number().int().min(0).max(1_000_000),
  status: z.enum(['ACTIVE', 'DRAFT', 'ARCHIVED']),
});

export async function updateProduct(form: FormData) {
  await requireStaff();
  const { id, price, offlineUnitsSold, status } = productSchema.parse(Object.fromEntries(form));
  const current = await prisma.product.findUniqueOrThrow({ where: { id }, select: { basePrice: true, publishedAt: true } });
  const oldPrice = Number(current.basePrice);
  await prisma.$transaction([
    prisma.product.update({
      where: { id },
      data: { basePrice: price, offlineUnitsSold, status, publishedAt: current.publishedAt ?? (status === 'ACTIVE' ? new Date() : null) },
    }),
    // Sizes priced the same as the product follow it; a size with its own price keeps it.
    prisma.productVariant.updateMany({ where: { productId: id, price: current.basePrice }, data: { price } }),
  ]);
  reindexProductSafe(id);
  revalidatePath('/', 'layout');
  // Nudge everyone who saved this piece if the price fell and it's still live.
  if (price < oldPrice && status === 'ACTIVE') {
    await notifyPriceDrop(id, oldPrice, price);
  }
}

// =============================================================
// EDIT PRODUCT DETAILS (description, text fields, price, status) — edit page
// =============================================================
const editProductSchema = z.object({
  id: z.string().cuid(),
  title: z.string().trim().min(2).max(160),
  subtitle: z.string().trim().max(160).optional(),
  description: z.string().trim().min(5).max(5000),
  careInstructions: z.string().trim().max(5000).optional(),
  fabric: z.string().trim().max(120).optional(),
  workType: z.string().trim().max(120).optional(),
  price: z.coerce.number().int().positive().max(1_000_000),
  compareAtPrice: z.coerce.number().int().min(0).max(1_000_000).optional(),
  status: z.enum(['ACTIVE', 'DRAFT', 'ARCHIVED']),
});

export async function updateProductDetails(form: FormData) {
  await requireStaff();
  const data = editProductSchema.parse({
    ...Object.fromEntries(form),
    featured: undefined,
  });
  const featured = form.get('featured') === 'on';
  const current = await prisma.product.findUniqueOrThrow({
    where: { id: data.id },
    select: { basePrice: true, publishedAt: true },
  });
  const oldPrice = Number(current.basePrice);

  await prisma.$transaction([
    prisma.product.update({
      where: { id: data.id },
      data: {
        title: data.title,
        subtitle: data.subtitle || null,
        description: data.description,
        careInstructions: data.careInstructions || null,
        fabric: data.fabric || null,
        workType: data.workType || null,
        basePrice: data.price,
        compareAtPrice: data.compareAtPrice && data.compareAtPrice > 0 ? data.compareAtPrice : null,
        status: data.status,
        featured,
        publishedAt: current.publishedAt ?? (data.status === 'ACTIVE' ? new Date() : null),
      },
    }),
    // Sizes priced the same as the product follow a price change; custom-priced sizes keep theirs.
    prisma.productVariant.updateMany({ where: { productId: data.id, price: current.basePrice }, data: { price: data.price } }),
  ]);

  reindexProductSafe(data.id);
  revalidatePath('/', 'layout');
  revalidatePath('/admin/products');
  if (data.price < oldPrice && data.status === 'ACTIVE') {
    await notifyPriceDrop(data.id, oldPrice, data.price);
  }
}

// =============================================================
// ADD A SIZE to an existing product (new variant + its own inventory)
// =============================================================
const addSizeSchema = z.object({
  productId: z.string().cuid(),
  size: z.string().trim().min(1).max(30),
  quantity: z.coerce.number().int().min(0).max(100_000),
});

export async function addProductSize(form: FormData) {
  await requireStaff();
  const { productId, size, quantity } = addSizeSchema.parse(Object.fromEntries(form));
  const product = await prisma.product.findUniqueOrThrow({
    where: { id: productId },
    select: { slug: true, basePrice: true, compareAtPrice: true, variants: { select: { size: true, position: true, color: true } } },
  });
  // Don't duplicate an existing size.
  if (product.variants.some((v) => (v.size ?? '').toLowerCase() === size.toLowerCase())) {
    throw new Error(`Size "${size}" already exists`);
  }
  const location =
    (await prisma.location.findFirst({ select: { id: true } })) ??
    (await prisma.location.create({ data: { code: 'MAIN', name: 'PYAR stock room' }, select: { id: true } }));

  const skuBase = product.slug.toUpperCase().replace(/[^A-Z0-9]+/g, '-').slice(0, 24);
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  const position = product.variants.reduce((m, v) => Math.max(m, v.position), -1) + 1;

  await prisma.productVariant.create({
    data: {
      productId,
      sku: `PYAR-${skuBase}-${size.toUpperCase().replace(/[^A-Z0-9]+/g, '')}-${rand}`,
      title: size,
      size,
      color: product.variants[0]?.color ?? null,
      price: product.basePrice,
      compareAtPrice: product.compareAtPrice,
      position,
      inventoryItems: { create: { locationId: location.id, quantity } },
    },
  });

  reindexProductSafe(productId);
  revalidatePath('/', 'layout');
  revalidatePath('/admin/products');
}

// =============================================================
// RESTOCK — set a variant's on-hand quantity; alert wishlisters on 0 → in-stock
// =============================================================
const restockSchema = z.object({
  itemId: z.string().cuid(),
  quantity: z.coerce.number().int().min(0).max(100_000),
});

/** Available units for a product = Σ over its variants of max(0, onHand − reserved). */
async function productAvailability(productId: string): Promise<number> {
  const items = await prisma.inventoryItem.findMany({
    where: { variant: { productId } },
    select: { quantity: true, reserved: true },
  });
  return items.reduce((s, i) => s + Math.max(0, i.quantity - i.reserved), 0);
}

export async function restockVariant(form: FormData) {
  await requireStaff();
  const { itemId, quantity } = restockSchema.parse(Object.fromEntries(form));
  const item = await prisma.inventoryItem.findUniqueOrThrow({
    where: { id: itemId },
    select: { id: true, quantity: true, locationId: true, variantId: true, variant: { select: { productId: true } } },
  });
  const productId = item.variant.productId;

  const availableBefore = await productAvailability(productId);
  const delta = quantity - item.quantity;

  await prisma.$transaction(async (tx) => {
    await tx.inventoryItem.update({ where: { id: itemId }, data: { quantity } });
    if (delta !== 0) {
      await tx.stockMovement.create({
        data: {
          variantId: item.variantId,
          locationId: item.locationId,
          delta,
          reason: 'PURCHASE_ORDER',
          note: 'Admin restock',
        },
      });
    }
  });

  const availableAfter = await productAvailability(productId);
  revalidatePath('/admin/inventory');
  revalidatePath('/', 'layout');

  // Edge trigger: product just went from out-of-stock to in-stock.
  if (availableBefore === 0 && availableAfter > 0) {
    await notifyBackInStock(productId);
  }
}

/** Append uploaded images to an existing product (used from the products list). */
export async function attachProductImages(productId: string, urls: string[]) {
  await requireStaff();
  const clean = Array.from(new Set(urls.map((u) => u.trim()).filter(Boolean))).slice(0, 12);
  if (clean.length === 0) return;
  const [count, product] = await Promise.all([
    prisma.productMedia.count({ where: { productId } }),
    prisma.product.findUniqueOrThrow({ where: { id: productId }, select: { title: true } }),
  ]);
  await prisma.productMedia.createMany({
    data: clean.map((url, i) => ({ productId, url, position: count + i, altText: product.title })),
  });
  reindexProductSafe(productId);
  revalidatePath('/', 'layout');
  revalidatePath('/admin/products');
}

// =============================================================
// CREATE PRODUCT  (with "dress code" / garment type)
// =============================================================
const STD_SIZES = ['M', 'L', 'XL', 'XXL'];

/** Parse the per-size editor's JSON into clean, de-duplicated {size, quantity} rows. */
function parseSizeStock(raw?: string): { size: string; quantity: number }[] {
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const seen = new Set<string>();
  const out: { size: string; quantity: number }[] = [];
  for (const row of parsed) {
    const size = String((row as { size?: unknown })?.size ?? '').trim();
    const qty = Math.trunc(Number((row as { quantity?: unknown })?.quantity ?? 0));
    const key = size.toLowerCase();
    if (!size || seen.has(key)) continue;
    seen.add(key);
    out.push({ size, quantity: Math.min(100_000, Math.max(0, Number.isFinite(qty) ? qty : 0)) });
  }
  return out;
}

const createProductSchema = z.object({
  title: z.string().trim().min(2).max(160),
  slug: z.string().trim().max(160).optional(),
  subtitle: z.string().trim().max(160).optional(),
  description: z.string().trim().min(5).max(5000),
  price: z.coerce.number().int().positive().max(1_000_000),
  compareAtPrice: z.coerce.number().int().min(0).max(1_000_000).optional(),
  dressType: z.enum(DRESS_TYPES.map((d) => d.handle) as [string, ...string[]]),
  fabric: z.string().trim().max(120).optional(),
  workType: z.string().trim().max(120).optional(),
  color: z.string().trim().max(60).optional(),
  sizes: z.string().trim().max(200).optional(),
  stock: z.coerce.number().int().min(0).max(100_000).optional(),
  // JSON from the per-size editor: [{ size, quantity }, …]
  sizeStock: z.string().trim().max(4000).optional(),
  images: z.string().trim().max(4000).optional(),
  status: z.enum(['ACTIVE', 'DRAFT', 'ARCHIVED']),
  featured: z.coerce.boolean().optional(),
});

export async function createProduct(form: FormData) {
  await requireStaff();
  const data = createProductSchema.parse({
    ...Object.fromEntries(form),
    featured: form.get('featured') === 'on',
  });

  // Unique slug
  const base = slugify(data.slug || data.title) || `product-${Date.now()}`;
  let slug = base;
  for (let i = 2; await prisma.product.findUnique({ where: { slug }, select: { id: true } }); i++) {
    slug = `${base}-${i}`;
  }

  // Per-size stock from the editor; fall back to the legacy sizes + flat stock.
  const sizeStock = parseSizeStock(data.sizeStock);
  const perSize: { size: string; quantity: number }[] =
    sizeStock.length > 0
      ? sizeStock
      : (data.sizes ? data.sizes.split(/[,\n]/).map((s) => s.trim()).filter(Boolean) : STD_SIZES)
          .map((size) => ({ size, quantity: data.stock ?? 0 }));
  const finalSizes = perSize.length ? perSize : STD_SIZES.map((size) => ({ size, quantity: data.stock ?? 0 }));
  const imageUrls = (data.images ?? '')
    .split(/[\n,]/)
    .map((u) => u.trim())
    .filter(Boolean);

  // Where the product lives: its own collection + "new-arrivals" + "all".
  const wantedHandles = Array.from(new Set([data.dressType, 'new-arrivals', 'all']));
  const collections = await prisma.collection.findMany({
    where: { handle: { in: wantedHandles } },
    select: { id: true, handle: true },
  });
  const category = await prisma.category.findUnique({ where: { slug: data.dressType }, select: { id: true } });

  // Inventory needs a stock location.
  const location =
    (await prisma.location.findFirst({ select: { id: true } })) ??
    (await prisma.location.create({ data: { code: 'MAIN', name: 'PYAR stock room' }, select: { id: true } }));

  const skuBase = slug.toUpperCase().replace(/[^A-Z0-9]+/g, '-').slice(0, 24);
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  const code = await nextProductCode(data.dressType);

  const created = await prisma.product.create({
    data: {
      slug,
      code,
      title: data.title,
      subtitle: data.subtitle || null,
      description: data.description,
      fabric: data.fabric || null,
      workType: data.workType || null,
      style: [DRESS_TYPES.find((d) => d.handle === data.dressType)?.label ?? data.dressType],
      basePrice: data.price,
      compareAtPrice: data.compareAtPrice && data.compareAtPrice > 0 ? data.compareAtPrice : null,
      status: data.status,
      featured: data.featured ?? false,
      publishedAt: data.status === 'ACTIVE' ? new Date() : null,
      media: {
        create: imageUrls.map((url, i) => ({
          url,
          altText: `${data.title}${data.color ? ` in ${data.color.toLowerCase()}` : ''}, view ${i + 1}`,
          position: i,
        })),
      },
      ...(category ? { categories: { create: [{ categoryId: category.id }] } } : {}),
      collections: { create: collections.map((c) => ({ collectionId: c.id })) },
      variants: {
        create: finalSizes.map(({ size, quantity }, i) => ({
          sku: `PYAR-${skuBase}-${size.toUpperCase().replace(/[^A-Z0-9]+/g, '')}-${rand}`,
          title: size,
          size,
          color: data.color || null,
          price: data.price,
          compareAtPrice: data.compareAtPrice && data.compareAtPrice > 0 ? data.compareAtPrice : null,
          position: i,
          inventoryItems: { create: { locationId: location.id, quantity } },
        })),
      },
    },
  });

  // Created from an Instagram post? Mark the post as done on /admin/instagram.
  const igMediaId = String(form.get('instagramMediaId') ?? '');
  if (/^\d+$/.test(igMediaId)) {
    await prisma.instagramImport.updateMany({ where: { mediaId: igMediaId }, data: { productId: created.id } });
  }

  reindexProductSafe(created.id);
  revalidatePath('/', 'layout');
  redirect('/admin/products');
}

// =============================================================
// COUPONS
// =============================================================
const toDateOrNull = (v: FormDataEntryValue | null) => {
  const s = typeof v === 'string' ? v.trim() : '';
  return s ? new Date(s) : null;
};
const toNumOrNull = (v: FormDataEntryValue | null) => {
  const s = typeof v === 'string' ? v.trim() : '';
  return s === '' ? null : Number(s);
};

const couponSchema = z.object({
  code: z.string().trim().min(3).max(32),
  title: z.string().trim().max(120).optional(),
  type: z.enum(['PERCENTAGE', 'FIXED', 'FREE_SHIPPING']),
  value: z.coerce.number().min(0).max(1_000_000),
});

export async function saveCoupon(form: FormData) {
  await requireStaff();
  const parsed = couponSchema.parse(Object.fromEntries(form));
  const code = parsed.code.toUpperCase();
  const data = {
    title: parsed.title || null,
    type: parsed.type,
    value: parsed.type === 'FREE_SHIPPING' ? 0 : parsed.value,
    minCartTotal: toNumOrNull(form.get('minCartTotal')),
    maxDiscount: toNumOrNull(form.get('maxDiscount')),
    usageLimit: (() => {
      const n = toNumOrNull(form.get('usageLimit'));
      return n == null ? null : Math.trunc(n);
    })(),
    perUserLimit: (() => {
      const n = toNumOrNull(form.get('perUserLimit'));
      return n == null || n < 1 ? null : Math.trunc(n);
    })(),
    startsAt: toDateOrNull(form.get('startsAt')),
    endsAt: toDateOrNull(form.get('endsAt')),
    active: form.get('active') === 'on',
  };
  await prisma.coupon.upsert({ where: { code }, create: { code, ...data }, update: data });
  revalidatePath('/admin/coupons');
}

export async function toggleCoupon(form: FormData) {
  await requireStaff();
  const id = z.string().cuid().parse(form.get('id'));
  const c = await prisma.coupon.findUniqueOrThrow({ where: { id }, select: { active: true } });
  await prisma.coupon.update({ where: { id }, data: { active: !c.active } });
  revalidatePath('/admin/coupons');
}

export async function deleteCoupon(form: FormData) {
  await requireStaff();
  await prisma.coupon.delete({ where: { id: z.string().cuid().parse(form.get('id')) } });
  revalidatePath('/admin/coupons');
}

// =============================================================
// PROMO BANNER (sale / exclusive discount bar)
// =============================================================
const PROMO_PLACEMENT = 'promo_bar';

export async function saveBanner(form: FormData) {
  await requireStaff();
  const title = String(form.get('title') ?? '').trim();
  if (title.length < 2) throw new Error('Banner needs a message');
  const data = {
    placement: PROMO_PLACEMENT,
    title,
    subtitle: String(form.get('subtitle') ?? '').trim() || null,
    linkUrl: String(form.get('linkUrl') ?? '').trim() || null,
    cta: String(form.get('cta') ?? '').trim() || null,
    imageUrl: '', // text promo bar — no image
    active: form.get('active') === 'on',
    startsAt: toDateOrNull(form.get('startsAt')),
    endsAt: toDateOrNull(form.get('endsAt')),
  };
  const id = String(form.get('id') ?? '').trim();
  if (id) await prisma.banner.update({ where: { id }, data });
  else await prisma.banner.create({ data });
  revalidatePath('/', 'layout');
}

export async function toggleBanner(form: FormData) {
  await requireStaff();
  const id = z.string().cuid().parse(form.get('id'));
  const b = await prisma.banner.findUniqueOrThrow({ where: { id }, select: { active: true } });
  await prisma.banner.update({ where: { id }, data: { active: !b.active } });
  revalidatePath('/', 'layout');
}

export async function deleteBanner(form: FormData) {
  await requireStaff();
  await prisma.banner.delete({ where: { id: z.string().cuid().parse(form.get('id')) } });
  revalidatePath('/', 'layout');
}

// =============================================================
// HOME HERO BANNER (main homepage banner — image + framing + text)
// =============================================================
const HERO_PLACEMENT = 'home_hero';

const heroSchema = z.object({
  imageUrl: z.string().trim().url('Upload or paste a banner image first').max(1000),
  mobileUrl: z.string().trim().max(1000).optional(),
  title: z.string().trim().max(120).optional(),
  subtitle: z.string().trim().max(200).optional(),
  cta: z.string().trim().max(60).optional(),
  linkUrl: z.string().trim().max(300).optional(),
  // Framing: focal point (0–100 %) + zoom (1–4×). Clamped server-side.
  focalX: z.coerce.number().min(0).max(100).default(50),
  focalY: z.coerce.number().min(0).max(100).default(50),
  scale: z.coerce.number().min(1).max(4).default(1),
});

export async function saveHeroBanner(form: FormData) {
  await requireStaff();
  const data = heroSchema.parse(Object.fromEntries(form));
  const payload = {
    placement: HERO_PLACEMENT,
    imageUrl: data.imageUrl,
    mobileUrl: data.mobileUrl || null,
    title: data.title || null,
    subtitle: data.subtitle || null,
    cta: data.cta || null,
    linkUrl: data.linkUrl || null,
    focalX: data.focalX,
    focalY: data.focalY,
    scale: data.scale,
    active: form.get('active') === 'on',
  };
  const existing = await prisma.banner.findFirst({ where: { placement: HERO_PLACEMENT }, select: { id: true } });
  if (existing) await prisma.banner.update({ where: { id: existing.id }, data: payload });
  else await prisma.banner.create({ data: payload });
  revalidatePath('/', 'layout');
  revalidatePath('/admin/homepage');
}

// =============================================================
// BLOG POSTS
// =============================================================
const postSchema = z.object({
  title: z.string().trim().min(2).max(200),
  slug: z.string().trim().max(200).optional(),
  excerpt: z.string().trim().max(500).optional(),
  bodyMarkdown: z.string().trim().min(1),
  coverImage: z.string().trim().max(600).optional(),
  author: z.string().trim().max(120).optional(),
  tags: z.string().trim().max(300).optional(),
  metaTitle: z.string().trim().max(200).optional(),
  metaDescription: z.string().trim().max(400).optional(),
});

async function uniquePostSlug(desired: string, excludeId?: string) {
  const base = slugify(desired) || `post-${Date.now()}`;
  let slug = base;
  for (let i = 2; ; i++) {
    const clash = await prisma.post.findUnique({ where: { slug }, select: { id: true } });
    if (!clash || clash.id === excludeId) return slug;
    slug = `${base}-${i}`;
  }
}

export async function savePost(form: FormData) {
  await requireStaff();
  const data = postSchema.parse(Object.fromEntries(form));
  const id = String(form.get('id') ?? '').trim();
  const published = form.get('published') === 'on';
  const tags = data.tags ? data.tags.split(',').map((t) => t.trim()).filter(Boolean) : [];
  const publishedAtInput = toDateOrNull(form.get('publishedAt'));

  const common = {
    title: data.title,
    excerpt: data.excerpt || null,
    bodyMarkdown: data.bodyMarkdown,
    coverImage: data.coverImage || null,
    author: data.author || null,
    tags,
    published,
    metaTitle: data.metaTitle || null,
    metaDescription: data.metaDescription || null,
  };

  if (id) {
    const existing = await prisma.post.findUniqueOrThrow({ where: { id }, select: { publishedAt: true } });
    const slug = await uniquePostSlug(data.slug || data.title, id);
    await prisma.post.update({
      where: { id },
      data: {
        ...common,
        slug,
        publishedAt: publishedAtInput ?? existing.publishedAt ?? (published ? new Date() : null),
      },
    });
  } else {
    const slug = await uniquePostSlug(data.slug || data.title);
    await prisma.post.create({
      data: { ...common, slug, publishedAt: publishedAtInput ?? (published ? new Date() : null) },
    });
  }
  revalidatePath('/blog');
  redirect('/admin/blog');
}

export async function deletePost(form: FormData) {
  await requireStaff();
  await prisma.post.delete({ where: { id: z.string().cuid().parse(form.get('id')) } });
  revalidatePath('/blog');
  revalidatePath('/admin/blog');
}

export async function approveReview(form: FormData) {
  await requireStaff();
  await prisma.review.update({ where: { id: z.string().cuid().parse(form.get('id')) }, data: { approved: true } });
  revalidatePath('/', 'layout');
}

export async function deleteReview(form: FormData) {
  await requireStaff();
  await prisma.review.delete({ where: { id: z.string().cuid().parse(form.get('id')) } });
  revalidatePath('/', 'layout');
}

// =============================================================
// HOME SECTIONS — "Shop by Collection" tiles + carousel slides
// Both are stored as Banner rows with a dedicated placement so admins can
// add / edit / reorder / remove them without a schema change.
// =============================================================
const HOME_CATEGORY = 'home_category';
const HOME_SLIDE = 'home_slide';
const HOME_PLACEMENTS = [HOME_CATEGORY, HOME_SLIDE] as const;

const homeCardSchema = z.object({
  id: z.string().cuid().optional(),
  placement: z.enum(HOME_PLACEMENTS),
  title: z.string().trim().min(1).max(120),
  subtitle: z.string().trim().max(160).optional(),
  cta: z.string().trim().max(60).optional(),
  linkUrl: z.string().trim().min(1).max(300),
  // A full URL (uploaded to S3) or a site path like /images/… (the original photos).
  imageUrl: z
    .string()
    .trim()
    .max(1000)
    .refine((v) => /^https?:\/\//i.test(v) || /^\/[^/]/.test(v), 'Upload or paste an image first'),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
});

export async function saveHomeCard(form: FormData) {
  await requireStaff();
  const data = homeCardSchema.parse(Object.fromEntries(form));
  const payload = {
    placement: data.placement,
    title: data.title,
    subtitle: data.subtitle || null,
    cta: data.cta || null,
    linkUrl: data.linkUrl,
    imageUrl: data.imageUrl,
    sortOrder: data.sortOrder,
    active: form.get('active') === 'on',
  };
  if (data.id) await prisma.banner.update({ where: { id: data.id }, data: payload });
  else await prisma.banner.create({ data: payload });
  revalidatePath('/', 'layout');
  revalidatePath('/admin/homepage');
}

export async function deleteHomeCard(form: FormData) {
  await requireStaff();
  const id = z.string().cuid().parse(form.get('id'));
  const b = await prisma.banner.findUniqueOrThrow({ where: { id }, select: { placement: true } });
  if (!(HOME_PLACEMENTS as readonly string[]).includes(b.placement)) throw new Error('Not a home section');
  await prisma.banner.delete({ where: { id } });
  revalidatePath('/', 'layout');
  revalidatePath('/admin/homepage');
}

// =============================================================
// TESTIMONIALS — admin-curated quotes shown on the home page
// =============================================================
const testimonialSchema = z.object({
  id: z.string().cuid().optional(),
  authorName: z.string().trim().min(2).max(120),
  location: z.string().trim().max(120).optional(),
  quote: z.string().trim().min(5).max(1000),
  rating: z.preprocess(
    (v) => (v === '' || v == null ? undefined : v),
    z.coerce.number().int().min(1).max(5).optional(),
  ),
  imageUrl: z.string().trim().max(1000).optional(),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
});

export async function saveTestimonial(form: FormData) {
  await requireStaff();
  const data = testimonialSchema.parse(Object.fromEntries(form));
  const payload = {
    authorName: data.authorName,
    location: data.location || null,
    quote: data.quote,
    rating: data.rating ?? null,
    imageUrl: data.imageUrl || null,
    sortOrder: data.sortOrder,
    active: form.get('active') === 'on',
  };
  if (data.id) await prisma.testimonial.update({ where: { id: data.id }, data: payload });
  else await prisma.testimonial.create({ data: payload });
  revalidatePath('/', 'layout');
  revalidatePath('/admin/testimonials');
}

export async function toggleTestimonial(form: FormData) {
  await requireStaff();
  const id = z.string().cuid().parse(form.get('id'));
  const t = await prisma.testimonial.findUniqueOrThrow({ where: { id }, select: { active: true } });
  await prisma.testimonial.update({ where: { id }, data: { active: !t.active } });
  revalidatePath('/', 'layout');
  revalidatePath('/admin/testimonials');
}

export async function deleteTestimonial(form: FormData) {
  await requireStaff();
  await prisma.testimonial.delete({ where: { id: z.string().cuid().parse(form.get('id')) } });
  revalidatePath('/', 'layout');
  revalidatePath('/admin/testimonials');
}

// =============================================================
// FEEDBACK — public /feedback submissions; admin can hide / delete
// =============================================================
export async function toggleFeedbackHidden(form: FormData) {
  await requireStaff();
  const id = z.string().cuid().parse(form.get('id'));
  const f = await prisma.feedback.findUniqueOrThrow({ where: { id }, select: { hidden: true } });
  await prisma.feedback.update({ where: { id }, data: { hidden: !f.hidden } });
  revalidatePath('/', 'layout'); // product pages show matching feedback
  revalidatePath('/feedback');
  revalidatePath('/admin/feedback');
}

export async function deleteFeedback(form: FormData) {
  await requireStaff();
  await prisma.feedback.delete({ where: { id: z.string().cuid().parse(form.get('id')) } });
  revalidatePath('/', 'layout'); // product pages show matching feedback
  revalidatePath('/feedback');
  revalidatePath('/admin/feedback');
}

// =============================================================
// FEATURE FLAGS
// =============================================================
const VALID_FLAG_KEYS = FLAGS.map((f) => f.key) as [FlagKey, ...FlagKey[]];

export async function toggleFlag(form: FormData) {
  await requireStaff();
  const session = await getServerSession(authOptions);
  const key = z.enum(VALID_FLAG_KEYS).parse(form.get('key'));
  const current = (await getFlags())[key];
  await prisma.featureFlag.upsert({
    where: { key },
    create: { key, enabled: !current, updatedById: session?.user?.id ?? null },
    update: { enabled: !current, updatedById: session?.user?.id ?? null },
  });
  revalidatePath('/', 'layout');
  revalidatePath('/admin/flags');
}
