import { baseEmail, button, heading, paragraph, esc, siteUrl, C, FONT_SANS, FONT_SERIF } from './base';
import { formatInr } from '../format';
import { absoluteUrl } from '../seo';

interface AlertProduct {
  title: string;
  slug: string;
  imageUrl?: string | null;
}

const REASON = 'You received this email because this piece is on your PYAR wishlist.';

function productCard(p: AlertProduct, priceHtml = ''): string {
  const url = siteUrl(`/product/${p.slug}`);
  const img = p.imageUrl
    ? `<a href="${esc(url)}"><img src="${esc(absoluteUrl(p.imageUrl))}" alt="${esc(p.title)}" width="220" style="display:block;width:220px;max-width:100%;height:auto;margin:0 auto;border-radius:6px;border:1px solid ${C.line};"></a>`
    : '';
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;background:${C.ivory};border-radius:8px;">
    <tr>
      <td align="center" style="padding:24px;">
        ${img}
        <div style="font-family:${FONT_SERIF};font-size:22px;line-height:1.3;color:${C.maroon};margin-top:16px;">${esc(p.title)}</div>
        ${priceHtml}
      </td>
    </tr>
  </table>`;
}

/** "Back in stock" nudge for a saved product. */
export function renderBackInStockEmail(p: AlertProduct): string {
  return baseEmail({
    preheader: `Good news — ${p.title} is back in stock. These go quickly.`,
    reason: REASON,
    body: `
      <div style="text-align:center;">
        ${heading("It's back in stock")}
        ${paragraph('A piece from your wishlist is available again. Popular sizes sell out fast, so don’t wait too long.', 'text-align:center;')}
      </div>
      ${productCard(p)}
      ${button(siteUrl(`/product/${p.slug}`), 'Shop it now')}
    `,
  });
}

/** "Price dropped" nudge for a saved product. */
export function renderPriceDropEmail(p: AlertProduct & { oldPrice: number; newPrice: number }): string {
  const save = Math.max(0, Math.round(p.oldPrice - p.newPrice));
  const percent = p.oldPrice > 0 ? Math.round((save / p.oldPrice) * 100) : 0;
  const price = `<div style="margin-top:10px;font-family:${FONT_SANS};">
      <span style="font-size:15px;color:${C.muted};text-decoration:line-through;">${formatInr(p.oldPrice)}</span>
      &nbsp;<span style="font-size:24px;font-weight:700;color:${C.maroon};">${formatInr(p.newPrice)}</span>
    </div>
    ${save > 0 ? `<div style="display:inline-block;margin-top:10px;padding:4px 12px;border-radius:12px;background:#E8F0E3;font-family:${FONT_SANS};font-size:12px;font-weight:700;color:${C.sage};">You save ${formatInr(save)}${percent ? ` (${percent}% off)` : ''}</div>` : ''}`;
  return baseEmail({
    preheader: `${p.title} just dropped to ${formatInr(p.newPrice)}${save ? ` — save ${formatInr(save)}` : ''}.`,
    reason: REASON,
    body: `
      <div style="text-align:center;">
        ${heading('A price drop on your wishlist')}
        ${paragraph('Something you saved is now available at a lower price.', 'text-align:center;')}
      </div>
      ${productCard(p, price)}
      ${button(siteUrl(`/product/${p.slug}`), 'Shop at the new price')}
    `,
  });
}
