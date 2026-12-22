import { NextResponse } from 'next/server';
import { z } from 'zod';
import { issueOtp } from '@/lib/otp';
import { rateLimit } from '@/lib/redis';

const schema = z.object({
  identifier: z
    .string()
    .refine((v) => v.includes('@') || /^[6-9]\d{9}$/.test(v), 'Enter a valid mobile or email'),
  purpose: z.enum(['LOGIN', 'REGISTER', 'PASSWORD_RESET', 'CHECKOUT_VERIFY']),
});

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'unknown';
  const rl = await rateLimit({ key: `otp:${ip}`, limit: 10, windowSec: 600 });
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests. Try later.' }, { status: 429 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });

  const r = await issueOtp(parsed.data);
  if (!r.sent) return NextResponse.json({ error: 'Please wait a minute before requesting another code.' }, { status: 429 });
  return NextResponse.json({ ok: true });
}
