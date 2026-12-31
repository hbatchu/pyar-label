import { baseEmail, btnPrimary } from './base';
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
  shippingAddress: { fullName: string; line1: string; city: string; state: string; pincode: string; phone: string };
  trackingUrl?: string;
}

export async function renderOrderConfirmationEmail(o: OrderEmailInput): Promise<string> {
  const rows = o.lines
    .map(
      (l) => `
    <tr>
      <td style="padding:12px 0;border-bottom:1px solid #EDE0C2;">
        <table><tr>
          ${l.imageUrl ? `<td width="56"><img src="${absoluteUrl(l.imageUrl)}" width="56" height="72" alt="" style="display:block;border-radius:4px;"></td>` : ''}
          <td style="padding-left:12px;">
            <div style="font-weight:600;">${l.title}</div>
            <div style="font-size:12px;color:#8A7A72;">${l.variantTitle} · Qty ${l.quantity}</div>
          </td>
        </tr></table>
      </td>
      <td align="right" style="padding:12px 0;border-bottom:1px solid #EDE0C2;">${formatInr(l.lineTotal)}</td>
    </tr>`,
    )
    .join('');

  return baseEmail({
    preheader: `Order ${o.orderNumber} confirmed — ${formatInr(o.grandTotal)}`,
    body: `
      <h1 style="margin:0 0 4px;font-family:'Playfair Display',serif;font-size:24px;color:#2A1F1A;">Thank you, ${o.customerName}</h1>
      <p style="margin:0 0 24px;color:#5C4A42;line-height:1.6;">
        Your order <strong>${o.orderNumber}</strong> is confirmed. We will send another update the moment it ships.
      </p>

      <table width="100%" style="font-size:14px;">${rows}</table>

      <table width="100%" style="font-size:14px;margin-top:16px;">
        <tr><td style="color:#5C4A42;">Subtotal</td><td align="right">${formatInr(o.subtotal)}</td></tr>
        ${o.discount ? `<tr><td style="color:#5C4A42;">Discount</td><td align="right">&minus; ${formatInr(o.discount)}</td></tr>` : ''}
        <tr><td style="color:#5C4A42;">Shipping</td><td align="right">${o.shipping === 0 ? 'Free' : formatInr(o.shipping)}</td></tr>
        <tr style="font-weight:700;font-size:16px;"><td style="padding-top:8px;">Total</td><td align="right" style="padding-top:8px;color:#6B0F1A;">${formatInr(o.grandTotal)}</td></tr>
      </table>

      <div style="margin-top:24px;padding:16px;border:2px solid #6B0F1A;background:#FBEFEF;border-radius:6px;">
        <div style="font-weight:700;font-size:15px;color:#6B0F1A;text-transform:uppercase;letter-spacing:0.04em;">
          📹 Record a 360° unboxing video
        </div>
        <div style="margin-top:6px;color:#2A1F1A;font-size:14px;line-height:1.5;">
          A continuous 360° video of you opening the <u>sealed</u> package is <strong style="color:#6B0F1A;">mandatory</strong>
          for any package issue. If your parcel arrives damaged, tampered, or with a wrong/missing item, we can only
          process a refund or replacement when you share this video. Please start filming <strong>before</strong> breaking
          the seal and show all sides of the package.
        </div>
      </div>

      <div style="margin-top:24px;padding:16px;background:#FBF4E6;border-radius:4px;">
        <div style="font-weight:600;margin-bottom:4px;">Shipping to</div>
        <div style="color:#5C4A42;font-size:14px;line-height:1.5;">
          ${o.shippingAddress.fullName}<br>
          ${o.shippingAddress.line1}<br>
          ${o.shippingAddress.city}, ${o.shippingAddress.state} ${o.shippingAddress.pincode}<br>
          ${o.shippingAddress.phone}
        </div>
      </div>

      ${o.trackingUrl ? `<p style="text-align:center;margin:24px 0;">${btnPrimary(o.trackingUrl, 'Track order')}</p>` : ''}
    `,
  });
}
