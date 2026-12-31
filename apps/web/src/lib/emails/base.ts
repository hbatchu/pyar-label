import { SITE_URL } from '../seo';
import { MERCHANT_TRADE_NAME, MERCHANT_ADDRESS_LINE, SUPPORT_EMAIL, SUPPORT_PHONE_DISPLAY } from '../legal';
import { WHATSAPP_NUMBER } from '../brand';

/**
 * Brand email shell shared by every transactional email.
 *
 * Built for real inboxes: table layout + inline styles (Gmail strips most
 * <style>; Outlook ignores flex, gradients and many paddings), web-safe font
 * stacks, a padded hidden preheader, and a light colour scheme so dark-mode
 * clients don't invert the brand colours into something unreadable.
 */

// Brand palette (kept in step with tailwind.config.ts)
export const C = {
  maroon: '#6B0F1A',
  maroonDeep: '#5A0A14',
  gold: '#C9A449',
  goldSoft: '#F3E7C4',
  ivory: '#FBF4E6',
  paper: '#FFFFFF',
  card: '#F5EBD6',
  line: '#EDE0C2',
  ink: '#2A1F1A',
  inkSoft: '#5C4A42',
  muted: '#8A7A72',
  sage: '#4F7942',
} as const;

export const FONT_SERIF = "Georgia,'Times New Roman',serif";
export const FONT_SANS = "'Helvetica Neue',Helvetica,Arial,sans-serif";

/** Escape text that came from users or the database before putting it in HTML. */
export function esc(value: string | number | null | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const siteUrl = (path = '/') => `${SITE_URL.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`;

/** Bulletproof button — a padded table cell, so it renders as a button in Outlook too. */
export function button(href: string, label: string, opts: { variant?: 'primary' | 'outline' } = {}): string {
  const primary = opts.variant !== 'outline';
  const bg = primary ? C.maroon : C.paper;
  const fg = primary ? C.ivory : C.maroon;
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;">
  <tr>
    <td align="center" bgcolor="${bg}" style="border-radius:4px;background:${bg};border:1px solid ${C.maroon};">
      <a href="${esc(href)}" target="_blank" style="display:inline-block;padding:14px 32px;font-family:${FONT_SANS};font-size:14px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:${fg};text-decoration:none;border-radius:4px;">${esc(label)}</a>
    </td>
  </tr>
</table>`;
}

/** @deprecated kept for older callers — use button(). */
export const btnPrimary = (href: string, label: string) => button(href, label);

/** Section heading inside the email body. */
export const heading = (text: string) =>
  `<h1 style="margin:0 0 12px;font-family:${FONT_SERIF};font-size:26px;line-height:1.25;font-weight:normal;color:${C.ink};">${text}</h1>`;

export const paragraph = (html: string, style = '') =>
  `<p style="margin:0 0 16px;font-family:${FONT_SANS};font-size:15px;line-height:1.65;color:${C.inkSoft};${style}">${html}</p>`;

/** Small uppercase label used above blocks ("Shipping to", "Order summary"). */
export const label = (text: string) =>
  `<div style="font-family:${FONT_SANS};font-size:11px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:${C.muted};margin:0 0 8px;">${text}</div>`;

export const divider = () =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="height:1px;line-height:1px;font-size:1px;background:${C.line};">&nbsp;</td></tr></table>`;

export interface BaseEmailOptions {
  /** Inbox preview line (shown after the subject). */
  preheader?: string;
  /** Email body HTML (already escaped where needed). */
  body: string;
  /** Show the "Need help?" block above the footer. Default true. */
  help?: boolean;
  /** Why the reader got this email — shown in the footer. */
  reason?: string;
}

export function baseEmail(opts: BaseEmailOptions): string {
  const year = new Date().getFullYear();
  const wa = `https://wa.me/${WHATSAPP_NUMBER}`;
  const preheader = esc(opts.preheader ?? '');
  // Filler stops clients pulling body text into the preview after the preheader.
  const filler = '&#847;&zwnj;&nbsp;'.repeat(60);
  const helpBlock =
    opts.help === false
      ? ''
      : `<tr>
          <td style="padding:0 40px 32px;" class="px">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.ivory};border-radius:6px;">
              <tr>
                <td style="padding:18px 20px;font-family:${FONT_SANS};font-size:14px;line-height:1.6;color:${C.inkSoft};">
                  <strong style="color:${C.ink};">Need help?</strong> We're happy to assist —
                  <a href="${wa}" style="color:${C.maroon};font-weight:600;text-decoration:none;">WhatsApp ${esc(SUPPORT_PHONE_DISPLAY)}</a>
                  or email <a href="mailto:${SUPPORT_EMAIL}" style="color:${C.maroon};font-weight:600;text-decoration:none;">${SUPPORT_EMAIL}</a>.
                </td>
              </tr>
            </table>
          </td>
        </tr>`;

  return `<!doctype html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="color-scheme" content="light">
  <meta name="supported-color-schemes" content="light">
  <title>${esc(MERCHANT_TRADE_NAME)}</title>
  <style>
    @media only screen and (max-width:620px) {
      .container { width:100% !important; }
      .px { padding-left:22px !important; padding-right:22px !important; }
      .stack { display:block !important; width:100% !important; border-left:0 !important; }
      .stack-flush { padding-left:0 !important; padding-right:0 !important; }
      .stack-gap { padding-top:16px !important; }
    }
    a { text-decoration:none; }
  </style>
</head>
<body style="margin:0;padding:0;background:${C.ivory};-webkit-text-size-adjust:100%;">
  <div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all;">${preheader}${filler}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.ivory};">
    <tr>
      <td align="center" style="padding:32px 12px;">
        <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background:${C.paper};border:1px solid ${C.line};border-radius:8px;">
          <!-- Brand bar -->
          <tr><td style="height:4px;line-height:4px;font-size:4px;background:${C.maroon};border-radius:8px 8px 0 0;">&nbsp;</td></tr>
          <!-- Header -->
          <tr>
            <td align="center" style="padding:32px 40px 24px;" class="px">
              <a href="${siteUrl('/')}" style="text-decoration:none;">
                <div style="font-family:${FONT_SERIF};font-size:34px;letter-spacing:4px;color:${C.maroon};line-height:1;">PYAR</div>
                <div style="font-family:${FONT_SANS};font-size:10px;letter-spacing:4px;color:${C.muted};margin-top:8px;">THE ETHNIC LABEL</div>
              </a>
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:18px auto 0;">
                <tr><td style="width:56px;height:2px;line-height:2px;font-size:2px;background:${C.gold};">&nbsp;</td></tr>
              </table>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:8px 40px 32px;font-family:${FONT_SANS};color:${C.ink};" class="px">
              ${opts.body}
            </td>
          </tr>
          ${helpBlock}
          <!-- Footer -->
          <tr>
            <td style="padding:28px 40px;background:${C.card};border-radius:0 0 8px 8px;" class="px">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="center" style="font-family:${FONT_SANS};font-size:13px;line-height:1.6;color:${C.inkSoft};">
                    <a href="${siteUrl('/collections/new-arrivals')}" style="color:${C.maroon};text-decoration:none;font-weight:600;">Shop new arrivals</a>
                    &nbsp;&middot;&nbsp;
                    <a href="${siteUrl('/account/orders')}" style="color:${C.maroon};text-decoration:none;font-weight:600;">Your orders</a>
                    &nbsp;&middot;&nbsp;
                    <a href="${siteUrl('/refund-policy')}" style="color:${C.maroon};text-decoration:none;font-weight:600;">Returns</a>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding-top:16px;font-family:${FONT_SANS};font-size:12px;line-height:1.6;color:${C.muted};">
                    ${opts.reason ? `${esc(opts.reason)}<br>` : ''}
                    &copy; ${year} ${esc(MERCHANT_TRADE_NAME)} &middot; ${esc(MERCHANT_ADDRESS_LINE)}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
