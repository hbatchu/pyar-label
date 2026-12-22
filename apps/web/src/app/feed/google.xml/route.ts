import { prisma } from '@/lib/db';
import { SITE_URL, SITE_NAME, absoluteUrl } from '@/lib/seo';

// Generated at request time (it queries the DB), never prerendered at build —
// the serverless DB may be paused during the build.
export const dynamic = 'force-dynamic';

const esc = (s: string) =>
  s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]!));

const money = (n: number) => `${n.toFixed(2)} INR`;

export async function GET() {
  const products = await prisma.product.findMany({
    where: { status: 'ACTIVE' },
    include: {
      media: { orderBy: { position: 'asc' } },
      variants: { where: { active: true }, include: { inventoryItems: true }, orderBy: { position: 'asc' } },
      categories: { include: { category: true } },
    },
    take: 5000,
  });

  const items = products
    .map((p) => {
      const image = p.media[0]?.url;
      if (!image) return ''; // Merchant Center requires an image
      const inStock = p.variants.some((v) => v.inventoryItems.some((ii) => ii.quantity - ii.reserved > 0));
      const base = Number(p.basePrice);
      const compare = p.compareAtPrice ? Number(p.compareAtPrice) : null;
      const onSale = compare && compare > base;
      const sku = p.variants[0]?.sku ?? p.id;
      const productType = p.categories[0]?.category.name ?? 'Ethnic Wear';
      const extraImages = p.media
        .slice(1, 11)
        .map((m) => `    <g:additional_image_link>${esc(absoluteUrl(m.url))}</g:additional_image_link>`)
        .join('\n');

      return `  <item>
    <g:id>${esc(sku)}</g:id>
    <g:item_group_id>${esc(p.id)}</g:item_group_id>
    <title>${esc(p.title)}</title>
    <description>${esc(p.description.slice(0, 5000))}</description>
    <link>${SITE_URL}/product/${esc(p.slug)}</link>
    <g:image_link>${esc(absoluteUrl(image))}</g:image_link>
${extraImages ? extraImages + '\n' : ''}    <g:availability>${inStock ? 'in_stock' : 'out_of_stock'}</g:availability>
    <g:condition>new</g:condition>
    <g:price>${money(onSale ? compare! : base)}</g:price>
${onSale ? `    <g:sale_price>${money(base)}</g:sale_price>\n` : ''}    <g:brand>${esc(SITE_NAME)}</g:brand>
    <g:mpn>${esc(sku)}</g:mpn>
    <g:identifier_exists>no</g:identifier_exists>
    <g:google_product_category>Apparel &amp; Accessories &gt; Clothing</g:google_product_category>
    <g:product_type>${esc(productType)}</g:product_type>
    <g:gender>female</g:gender>
    <g:age_group>adult</g:age_group>
    ${p.fabric ? `<g:material>${esc(p.fabric)}</g:material>` : ''}
    <g:shipping>
      <g:country>IN</g:country>
      <g:price>0.00 INR</g:price>
    </g:shipping>
  </item>`;
    })
    .filter(Boolean)
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
  <title>${esc(SITE_NAME)}</title>
  <link>${SITE_URL}</link>
  <description>Product feed for Google Merchant Center</description>
${items}
</channel>
</rss>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}
