import { baseEmail, button, heading, paragraph, esc, C, FONT_SANS } from './base';

export async function renderMagicLinkEmail(opts: { url: string }): Promise<string> {
  return baseEmail({
    preheader: 'Your secure sign-in link for PYAR. It expires in 15 minutes.',
    reason: 'You received this email because someone asked to sign in to PYAR with this address.',
    help: false,
    body: `
      <div style="text-align:center;">
        ${heading('Sign in to your account')}
        ${paragraph('Tap the button below to sign in securely. No password needed — the link expires in 15 minutes and can be used once.', 'text-align:center;')}
      </div>
      <div style="margin:8px 0 24px;">${button(opts.url, 'Sign in to PYAR')}</div>
      <p style="margin:0 0 6px;font-family:${FONT_SANS};font-size:12px;line-height:1.6;color:${C.muted};">
        Button not working? Copy and paste this link into your browser:
      </p>
      <p style="margin:0 0 24px;font-family:${FONT_SANS};font-size:12px;line-height:1.5;word-break:break-all;">
        <a href="${esc(opts.url)}" style="color:${C.maroon};">${esc(opts.url)}</a>
      </p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.ivory};border-radius:6px;">
        <tr>
          <td style="padding:14px 18px;font-family:${FONT_SANS};font-size:13px;line-height:1.6;color:${C.inkSoft};">
            Didn't request this? You can safely ignore this email — nobody can access your account without this link.
          </td>
        </tr>
      </table>`,
  });
}
