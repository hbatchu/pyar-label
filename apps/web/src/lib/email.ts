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
 * All transactional email goes through SES. From an EC2/ECS instance with the
 * right IAM role, 62,000 emails/month are free; everything above is $0.10/1k.
 */
export async function sendEmail(input: EmailInput): Promise<string | undefined> {
  const from = process.env.SES_FROM_EMAIL;
  if (!from) throw new Error('SES_FROM_EMAIL not configured');

  const toAddresses = Array.isArray(input.to) ? input.to : [input.to];
  const cmd = new SendEmailCommand({
    Source: from,
    Destination: { ToAddresses: toAddresses },
    Message: {
      Subject: { Data: input.subject, Charset: 'UTF-8' },
      Body: {
        Html: { Data: input.html, Charset: 'UTF-8' },
        Text: input.text ? { Data: input.text, Charset: 'UTF-8' } : undefined,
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
