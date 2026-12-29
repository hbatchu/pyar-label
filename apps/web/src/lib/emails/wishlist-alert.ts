import { baseEmail, btnPrimary } from './base';
import { formatInr } from '../format';

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://pyar.co.in';

interface AlertProduct {
  title: string;
  slug: string;
  imageUrl?: string | null;
}

function productCard(p: AlertProduct): string {
  const img = p.imageUrl
    ? `<img src="${p.imageUrl}" alt="${p.title}" width="160" style="width:160px;max-width:40%;border-radius:6px;display:block;margin:0 auto 16px;">`
    : '';
  return `${img}<div style="font-family:'Playfair Display',Georgia,serif;font-size:22px;color:#6B0F1A;text-align:center;margin-bottom:4px;">${p.title}</div>`;
}

/** "Back in stock" nudge for a saved product. */
export function renderBackInStockEmail(p: AlertProduct): string {
  const url = `${SITE}/product/${p.slug}`;
  return baseEmail({
    preheader: `${p.title} is back in stock`,
    body: `
      <p style="font-size:16px;margin:0 0 16px;">Good news — a piece on your wishlist is available again.</p>
      ${productCard(p)}
      <p style="font-size:14px;color:#5C4A42;text-align:center;margin:0 0 24px;">These go quickly. Grab yours before it sells out again.</p>
      <div style="text-align:center;">${btnPrimary(url, 'Shop it now')}</div>
    `,
  });
}

/** "Price dropped" nudge for a saved product. */
export function renderPriceDropEmail(p: AlertProduct & { oldPrice: number; newPrice: number }): string {
  const url = `${SITE}/product/${p.slug}`;
  const save = Math.max(0, Math.round(p.oldPrice - p.newPrice));
  return baseEmail({
    preheader: `${p.title} just dropped to ${formatInr(p.newPrice)}`,
    body: `
      <p style="font-size:16px;margin:0 0 16px;">A piece on your wishlist just dropped in price.</p>
      ${productCard(p)}
      <p style="text-align:center;margin:0 0 20px;">
        <span style="font-size:14px;color:#8A7A72;text-decoration:line-through;">${formatInr(p.oldPrice)}</span>
        &nbsp;<span style="font-size:22px;font-weight:700;color:#6B0F1A;">${formatInr(p.newPrice)}</span>
        ${save > 0 ? `&nbsp;<span style="font-size:13px;color:#4F7942;font-weight:600;">Save ${formatInr(save)}</span>` : ''}
      </p>
      <div style="text-align:center;">${btnPrimary(url, 'Shop at the new price')}</div>
    `,
  });
}
