import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { prisma } from './db';
import { sendEmail } from './email';
import { renderOtpEmail } from './emails/otp';
import type { OtpPurpose } from '@prisma/client';

const OTP_TTL_MIN = 10;
const MAX_RECENT_OTPS = 3;        // per identifier in last minute

export function generateOtpCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

/**
 * Create + dispatch an OTP for an email or phone.
 * For phone (10-digit or +91...), swap `sendSms` for your SMS provider (MSG91).
 */
export async function issueOtp(opts: {
  identifier: string;
  purpose: OtpPurpose;
}): Promise<{ sent: boolean; cooldownSec?: number }> {
  const recent = await prisma.otp.count({
    where: {
      identifier: opts.identifier,
      createdAt: { gt: new Date(Date.now() - 60_000) },
    },
  });
  if (recent >= MAX_RECENT_OTPS) return { sent: false, cooldownSec: 60 };

  const code = generateOtpCode();
  const codeHash = await bcrypt.hash(code, 10);
  const expiresAt = new Date(Date.now() + OTP_TTL_MIN * 60_000);

  await prisma.otp.create({
    data: { identifier: opts.identifier, codeHash, purpose: opts.purpose, expiresAt },
  });

  if (opts.identifier.includes('@')) {
    await sendEmail({
      to: opts.identifier,
      subject: `Your PYAR code: ${code}`,
      html: await renderOtpEmail({ code, minutes: OTP_TTL_MIN }),
    });
  } else {
    await sendSms(opts.identifier, code);
  }

  return { sent: true };
}

async function sendSms(phone: string, code: string): Promise<void> {
  const key = process.env.MSG91_AUTH_KEY;
  const tmpl = process.env.MSG91_OTP_TEMPLATE_ID;
  const sender = process.env.MSG91_SENDER_ID ?? 'PYARIN';
  if (!key || !tmpl) {
    console.warn('[otp] SMS provider not configured — code would be', code);
    return;
  }
  const to = phone.replace(/\D/g, '').slice(-10);
  const res = await fetch(
    `https://control.msg91.com/api/v5/otp?template_id=${tmpl}&mobile=91${to}&authkey=${key}&sender=${sender}&otp=${code}`,
    { method: 'POST' },
  );
  if (!res.ok) throw new Error(`MSG91 send failed: ${res.status}`);
}
