import { baseEmail } from './base';

export async function renderOtpEmail(opts: { code: string; minutes: number }): Promise<string> {
  return baseEmail({
    preheader: `Your PYAR verification code is ${opts.code}`,
    body: `
      <h1 style="margin:0 0 12px;font-family:'Playfair Display',serif;font-size:24px;color:#2A1F1A;">Your verification code</h1>
      <p style="margin:0 0 24px;color:#5C4A42;line-height:1.6;">Use the code below to continue. It expires in ${opts.minutes} minutes.</p>
      <div style="text-align:center;padding:24px;background:#FBF4E6;border-radius:4px;letter-spacing:0.5em;font-family:'Courier New',monospace;font-size:32px;color:#6B0F1A;font-weight:700;">${opts.code}</div>
      <p style="margin:24px 0 0;font-size:12px;color:#8A7A72;">Never share this code. PYAR will never ask you for it over phone, email, or chat.</p>`,
  });
}
