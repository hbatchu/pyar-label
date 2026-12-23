/**
 * Minimal brand-aligned HTML email shell.
 * Keep inline styles — Gmail strips <style>.
 */
export function baseEmail(opts: { preheader?: string; body: string }): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Pyar</title>
</head>
<body style="margin:0;padding:0;background:#FBF4E6;font-family:'Inter',Arial,sans-serif;color:#2A1F1A;">
  <span style="display:none;max-height:0;overflow:hidden">${opts.preheader ?? ''}</span>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FBF4E6;padding:40px 16px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FEFCF7;border:1px solid #EDE0C2;border-radius:8px;overflow:hidden;">
        <tr>
          <td align="center" style="padding:32px 24px 8px;">
            <div style="font-family:'Playfair Display',Georgia,serif;font-size:32px;color:#6B0F1A;letter-spacing:0.02em;">PYAR</div>
            <div style="font-size:10px;letter-spacing:0.3em;color:#8A7A72;margin-top:4px;">THE ETHNIC LABEL</div>
            <div style="width:48px;height:2px;background:linear-gradient(90deg,#D4AF37,#C9A449,#B8860B);margin:16px auto 0;"></div>
          </td>
        </tr>
        <tr><td style="padding:24px 32px 32px;">${opts.body}</td></tr>
        <tr>
          <td style="padding:24px;background:#F5EBD6;color:#5C4A42;font-size:12px;text-align:center;">
            <div>© ${new Date().getFullYear()} PYAR The Ethnic Label</div>
            <div style="margin-top:4px;">
              <a href="https://pyarethniclabel.in" style="color:#6B0F1A;text-decoration:none;">pyarethniclabel.in</a> &middot;
              <a href="mailto:support@pyarethniclabel.in" style="color:#6B0F1A;text-decoration:none;">support@pyarethniclabel.in</a>
            </div>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export const btnPrimary = (href: string, label: string) =>
  `<a href="${href}" style="display:inline-block;background:#6B0F1A;color:#FBF4E6;padding:14px 28px;border-radius:4px;font-weight:600;text-decoration:none;letter-spacing:0.05em;">${label}</a>`;
