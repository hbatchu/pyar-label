import { baseEmail, heading, paragraph, esc, C, FONT_SANS } from './base';

export async function renderOtpEmail(opts: { code: string; minutes: number }): Promise<string> {
  const code = esc(opts.code);
  return baseEmail({
    preheader: `${opts.code} is your PYAR verification code. It expires in ${opts.minutes} minutes.`,
    reason: 'You received this email because a verification code was requested for your PYAR account.',
    help: false,
    body: `
      <div style="text-align:center;">
        ${heading('Your verification code')}
        ${paragraph('Enter this code to continue. For your security, it can only be used once.', 'text-align:center;')}
      </div>
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:8px auto 12px;">
        <tr>
          <td style="padding:20px 32px;background:${C.ivory};border:1px dashed ${C.gold};border-radius:8px;font-family:'Courier New',Courier,monospace;font-size:34px;font-weight:700;letter-spacing:10px;color:${C.maroon};text-align:center;">
            ${code}
          </td>
        </tr>
      </table>
      <p style="margin:0 0 24px;text-align:center;font-family:${FONT_SANS};font-size:13px;color:${C.muted};">
        Expires in <strong style="color:${C.ink};">${opts.minutes} minutes</strong>
      </p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.ivory};border-radius:6px;">
        <tr>
          <td style="padding:14px 18px;font-family:${FONT_SANS};font-size:13px;line-height:1.6;color:${C.inkSoft};">
            <strong style="color:${C.ink};">Keep this code private.</strong> PYAR will never ask for it by phone,
            email or chat. If you didn't request it, you can ignore this email — your account is safe.
          </td>
        </tr>
      </table>`,
  });
}
