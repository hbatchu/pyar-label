import { prisma } from './db';
import { sendEmailAsync } from './email';
import { isFlagEnabled } from './flags';
import { renderBackInStockEmail, renderPriceDropEmail } from './emails/wishlist-alert';

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://pyar.co.in';

interface Recipient {
  email: string | null;
  phone: string | null;
}

async function wishlistersOf(productId: string) {
  const items = await prisma.wishlistItem.findMany({
    where: { productId },
    select: { user: { select: { email: true, phone: true } } },
  });
  return items.map((i) => i.user as Recipient).filter((u) => u.email || u.phone);
}

async function productCardData(productId: string) {
  const p = await prisma.product.findUnique({
    where: { id: productId },
    select: { title: true, slug: true, status: true, media: { take: 1, orderBy: { position: 'asc' }, select: { url: true } } },
  });
  if (!p || p.status !== 'ACTIVE') return null;
  return { title: p.title, slug: p.slug, imageUrl: p.media[0]?.url ?? null };
}

/**
 * Best-effort promotional SMS via MSG91 flow. Silently skipped unless both an
 * auth key and an approved DLT flow template id are configured, so missing SMS
 * never breaks the alert — email is the guaranteed channel.
 */
async function sendAlertSms(phone: string, vars: Record<string, string>): Promise<void> {
  const key = process.env.MSG91_AUTH_KEY;
  const flow = process.env.MSG91_ALERT_TEMPLATE_ID;
  if (!key || !flow) return;
  const to = `91${phone.replace(/\D/g, '').slice(-10)}`;
  try {
    await fetch('https://control.msg91.com/api/v5/flow/', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authkey: key },
      body: JSON.stringify({ template_id: flow, recipients: [{ mobiles: to, ...vars }] }),
    });
  } catch (err) {
    console.error('[wishlist-alerts] SMS send failed', err);
  }
}

/** Notify everyone who wishlisted a product that it is back in stock. */
export async function notifyBackInStock(productId: string): Promise<void> {
  try {
    if (!(await isFlagEnabled('wishlist_alerts'))) return;
    const product = await productCardData(productId);
    if (!product) return;
    const recipients = await wishlistersOf(productId);
    if (recipients.length === 0) return;

    const html = renderBackInStockEmail(product);
    for (const r of recipients) {
      if (r.email) sendEmailAsync({ to: r.email, subject: `Back in stock: ${product.title}`, html });
      if (r.phone) void sendAlertSms(r.phone, { VAR1: product.title, VAR2: `${SITE}/product/${product.slug}` });
    }
    console.info(`[wishlist-alerts] back-in-stock → ${recipients.length} saver(s) for ${product.slug}`);
  } catch (err) {
    console.error('[wishlist-alerts] notifyBackInStock failed', err);
  }
}

/** Notify everyone who wishlisted a product that its price dropped. */
export async function notifyPriceDrop(productId: string, oldPrice: number, newPrice: number): Promise<void> {
  try {
    if (newPrice >= oldPrice) return;
    if (!(await isFlagEnabled('wishlist_alerts'))) return;
    const product = await productCardData(productId);
    if (!product) return;
    const recipients = await wishlistersOf(productId);
    if (recipients.length === 0) return;

    const html = renderPriceDropEmail({ ...product, oldPrice, newPrice });
    for (const r of recipients) {
      if (r.email) sendEmailAsync({ to: r.email, subject: `Price drop: ${product.title}`, html });
      if (r.phone)
        void sendAlertSms(r.phone, { VAR1: product.title, VAR2: `${SITE}/product/${product.slug}` });
    }
    console.info(`[wishlist-alerts] price-drop → ${recipients.length} saver(s) for ${product.slug}`);
  } catch (err) {
    console.error('[wishlist-alerts] notifyPriceDrop failed', err);
  }
}
