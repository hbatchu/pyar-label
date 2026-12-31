import { baseEmail, button, heading, paragraph, label, divider, esc, siteUrl, C, FONT_SANS, FONT_SERIF } from './base';
import { formatInr } from '../format';
import { absoluteUrl } from '../seo';

export interface OrderEmailLine {
  title: string;
  variantTitle: string;
  quantity: number;
  lineTotal: number;
  imageUrl?: string;
}

export interface OrderEmailInput {
  orderNumber: string;
  customerName: string;
  placedAt: Date;
  lines: OrderEmailLine[];
  subtotal: number;
  shipping: number;
  discount: number;
  tax: number;
  grandTotal: number;
  pointsRedeemed?: number;
  paymentMethod?: string | null;
  shippingAddress: {
    fullName: string;
    line1: string;
    line2?: string | null;
    landmark?: string | null;
    city: string;
    state: string;
    pincode: string;
    phone: string;
  };
  trackingUrl?: string;
}

const PAYMENT_LABEL: Record<string, string> = {
  UPI: 'UPI',
  CARD: 'Card',
  NETBANKING: 'Net banking',
  WALLET: 'Wallet',
  EMI: 'EMI',
  COD: 'Cash on delivery',
  OTHER: 'Online payment',
};

const td = (extra = '') => `font-family:${FONT_SANS};font-size:14px;line-height:1.5;color:${C.inkSoft};${extra}`;

function summaryRow(name: string, value: string, opts: { strong?: boolean; color?: string } = {}) {
  const weight = opts.strong ? 'font-weight:700;font-size:16px;color:' + C.ink + ';' : '';
  return `<tr>
    <td style="${td('padding:5px 0;' + weight)}">${name}</td>
    <td align="right" style="${td('padding:5px 0;' + weight + (opts.color ? `color:${opts.color};` : ''))}">${value}</td>
  </tr>`;
}

export async function renderOrderConfirmationEmail(o: OrderEmailInput): Promise<string> {
  const firstName = esc(o.customerName.trim().split(/\s+/)[0] || 'there');
  const placed = o.placedAt.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  const payment = o.paymentMethod ? PAYMENT_LABEL[o.paymentMethod] ?? 'Online payment' : 'Paid online';
  const orderUrl = siteUrl(`/account/orders/${encodeURIComponent(o.orderNumber)}`);
  const itemCount = o.lines.reduce((s, l) => s + l.quantity, 0);

  const items = o.lines
    .map(
      (l) => `<tr>
      <td width="72" valign="top" style="padding:16px 0;border-bottom:1px solid ${C.line};">
        ${
          l.imageUrl
            ? `<img src="${esc(absoluteUrl(l.imageUrl))}" width="64" height="84" alt="" style="display:block;width:64px;height:84px;object-fit:cover;border-radius:4px;border:1px solid ${C.line};">`
            : `<div style="width:64px;height:84px;background:${C.card};border-radius:4px;"></div>`
        }
      </td>
      <td valign="top" style="padding:16px 12px;border-bottom:1px solid ${C.line};">
        <div style="font-family:${FONT_SANS};font-size:15px;font-weight:600;line-height:1.4;color:${C.ink};">${esc(l.title)}</div>
        <div style="font-family:${FONT_SANS};font-size:13px;line-height:1.5;color:${C.muted};margin-top:4px;">
          Size: ${esc(l.variantTitle)} &nbsp;&middot;&nbsp; Qty: ${l.quantity}
        </div>
      </td>
      <td valign="top" align="right" style="padding:16px 0;border-bottom:1px solid ${C.line};font-family:${FONT_SANS};font-size:15px;font-weight:600;color:${C.ink};white-space:nowrap;">
        ${formatInr(l.lineTotal)}
      </td>
    </tr>`,
    )
    .join('');

  const a = o.shippingAddress;
  const address = [
    `<strong style="color:${C.ink};">${esc(a.fullName)}</strong>`,
    esc(a.line1),
    a.line2 ? esc(a.line2) : '',
    a.landmark ? `Landmark: ${esc(a.landmark)}` : '',
    `${esc(a.city)}, ${esc(a.state)} ${esc(a.pincode)}`,
    `Phone: ${esc(a.phone)}`,
  ]
    .filter(Boolean)
    .join('<br>');

  const step = (n: number, title: string, text: string) => `<tr>
    <td width="36" valign="top" style="padding:0 0 14px;">
      <div style="width:26px;height:26px;line-height:26px;border-radius:13px;background:${n === 1 ? C.maroon : C.card};color:${n === 1 ? C.ivory : C.maroon};text-align:center;font-family:${FONT_SANS};font-size:13px;font-weight:700;">${n}</div>
    </td>
    <td valign="top" style="padding:2px 0 14px;font-family:${FONT_SANS};font-size:14px;line-height:1.5;color:${C.inkSoft};">
      <strong style="color:${C.ink};">${title}</strong><br>${text}
    </td>
  </tr>`;

  return baseEmail({
    preheader: `Thank you for your order! ${o.orderNumber} · ${formatInr(o.grandTotal)} · ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`,
    reason: 'You received this email because you placed an order with us.',
    body: `
      <!-- Confirmed badge -->
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto 20px;">
        <tr>
          <td style="background:#E8F0E3;border-radius:20px;padding:6px 16px;font-family:${FONT_SANS};font-size:12px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:${C.sage};">
            &#10003;&nbsp; Order confirmed
          </td>
        </tr>
      </table>

      <div style="text-align:center;">
        ${heading(`Thank you, ${firstName}!`)}
        ${paragraph(`We've received your payment and your order is being prepared with care. We'll let you know as soon as it ships.`, 'text-align:center;')}
      </div>

      <!-- Order meta -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 28px;border:1px solid ${C.line};border-radius:6px;">
        <tr>
          <td class="stack" width="33%" style="padding:16px 18px;">
            ${label('Order number')}
            <div style="font-family:${FONT_SANS};font-size:15px;font-weight:700;color:${C.maroon};">${esc(o.orderNumber)}</div>
          </td>
          <td class="stack" width="33%" style="padding:16px 18px;border-left:1px solid ${C.line};">
            ${label('Order date')}
            <div style="font-family:${FONT_SANS};font-size:15px;color:${C.ink};">${placed}</div>
          </td>
          <td class="stack" width="34%" style="padding:16px 18px;border-left:1px solid ${C.line};">
            ${label('Payment')}
            <div style="font-family:${FONT_SANS};font-size:15px;color:${C.ink};">${esc(payment)}</div>
          </td>
        </tr>
      </table>

      ${label(`Your items (${itemCount})`)}
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${C.line};">
        ${items}
      </table>

      <!-- Totals -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:14px;">
        ${summaryRow('Subtotal', formatInr(o.subtotal))}
        ${o.discount ? summaryRow('Discount', `&minus; ${formatInr(o.discount)}`, { color: C.sage }) : ''}
        ${o.pointsRedeemed ? summaryRow('Pyar points', `&minus; ${formatInr(o.pointsRedeemed)}`, { color: C.sage }) : ''}
        ${summaryRow('Shipping', o.shipping === 0 ? `<span style="color:${C.sage};font-weight:600;">Free</span>` : formatInr(o.shipping))}
        <tr><td colspan="2" style="padding:8px 0 4px;">${divider()}</td></tr>
        ${summaryRow('Total paid', formatInr(o.grandTotal), { strong: true, color: C.maroon })}
        <tr><td colspan="2" style="${td('font-size:12px;color:' + C.muted + ';')}">Inclusive of all taxes</td></tr>
      </table>

      <!-- 360° unboxing notice -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px;border:2px solid ${C.maroon};border-radius:6px;background:#FBEFEF;">
        <tr>
          <td style="padding:18px 20px;">
            <div style="font-family:${FONT_SANS};font-size:14px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:${C.maroon};">
              &#9888;&nbsp; Important: record a 360&deg; unboxing video
            </div>
            <div style="font-family:${FONT_SANS};font-size:14px;line-height:1.6;color:${C.ink};margin-top:8px;">
              A continuous 360&deg; video of opening the <strong>sealed</strong> package is
              <strong style="color:${C.maroon};">mandatory</strong> for any claim. If your parcel arrives damaged,
              tampered with, or with a wrong or missing item, we can only offer a refund or replacement with this
              video. Start recording <strong>before</strong> breaking the seal and show every side of the package.
            </div>
          </td>
        </tr>
      </table>

      <!-- Address + next steps -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px;">
        <tr>
          <td class="stack stack-flush" width="50%" valign="top" style="padding-right:12px;">
            ${label('Shipping to')}
            <div style="font-family:${FONT_SANS};font-size:14px;line-height:1.65;color:${C.inkSoft};">${address}</div>
          </td>
          <td class="stack stack-flush stack-gap" width="50%" valign="top" style="padding-left:12px;">
            ${label('What happens next')}
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
              ${step(1, 'Packing', 'We quality-check and pack your order.')}
              ${step(2, 'Shipped', 'Tracking details appear on your order page.')}
              ${step(3, 'Delivered', 'Free shipping across India.')}
            </table>
          </td>
        </tr>
      </table>

      <div style="margin-top:28px;">
        ${button(o.trackingUrl || orderUrl, o.trackingUrl ? 'Track your order' : 'View your order')}
      </div>

      <p style="margin:28px 0 0;text-align:center;font-family:${FONT_SERIF};font-size:16px;font-style:italic;color:${C.maroon};">
        A little PYAR in every outfit.
      </p>
    `,
  });
}
