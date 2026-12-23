import { baseEmail, btnPrimary } from './base';

export async function renderMagicLinkEmail(opts: { url: string }): Promise<string> {
  return baseEmail({
    preheader: 'Your PYAR sign-in link',
    body: `
      <h1 style="margin:0 0 12px;font-family:'Playfair Display',serif;font-size:24px;color:#2A1F1A;">Sign in to your account</h1>
      <p style="margin:0 0 24px;line-height:1.6;color:#5C4A42;">
        Click the button below to continue to pyarethniclabel.in. The link expires in 15 minutes.
      </p>
      <p style="margin:24px 0;text-align:center;">${btnPrimary(opts.url, 'Sign in to Pyar')}</p>
      <p style="margin:24px 0 0;font-size:12px;color:#8A7A72;line-height:1.6;">
        If you did not request this email, you can safely ignore it — nobody can access your account without this link.
      </p>`,
  });
}
