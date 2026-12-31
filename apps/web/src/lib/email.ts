import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';

const ses = new SESClient({ region: process.env.AWS_REGION ?? 'ap-south-1' });

export interface EmailInput {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
}

/**
 * Plain-text alternative generated from the HTML. Sending both parts improves
 * deliverability (HTML-only mail scores worse with spam filters) and serves
 * text-only readers.
 */
export function htmlToText(html: string): string {
  return html
    .replace(/<head[\s\S]*?<\/head>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<div style="display:none[\s\S]*?<\/div>/i, '') // hidden preheader
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (_m, href: string, text: string) => {
      const label = text.replace(/<[^>]+>/g, '').trim();
      return label && label !== href ? `${label} (${href})` : href;
    })
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|tr|h[1-6]|table)>/gi, '\n')
    .replace(/<\/td>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&middot;/g, '·')
    .replace(/&minus;/g, '-')
    .replace(/&deg;/g, '°')
    .replace(/&#10003;/g, '✓')
    .replace(/&#9888;/g, '!')
    .replace(/&copy;/g, '©')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&#?[a-z0-9]+;/gi, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * All transactional email goes through SES. From an EC2/ECS instance with the
 * right IAM role, 62,000 emails/month are free; everything above is $0.10/1k.
 */
export async function sendEmail(input: EmailInput): Promise<string | undefined> {
  const from = process.env.SES_FROM_EMAIL;
  if (!from) throw new Error('SES_FROM_EMAIL not configured');

  const toAddresses = Array.isArray(input.to) ? input.to : [input.to];
  const text = input.text ?? htmlToText(input.html);
  const cmd = new SendEmailCommand({
    Source: from,
    Destination: { ToAddresses: toAddresses },
    Message: {
      Subject: { Data: input.subject, Charset: 'UTF-8' },
      Body: {
        Html: { Data: input.html, Charset: 'UTF-8' },
        Text: { Data: text, Charset: 'UTF-8' },
      },
    },
    ReplyToAddresses: input.replyTo ? [input.replyTo] : undefined,
  });
  const res = await ses.send(cmd);
  return res.MessageId;
}

/** Fire-and-forget wrapper for non-blocking paths (never throws). */
export function sendEmailAsync(input: EmailInput) {
  sendEmail(input).catch((err) => {
    console.error('[email] send failed', { subject: input.subject, err });
  });
}
