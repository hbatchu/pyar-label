import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { rateLimit } from '@/lib/redis';

const schema = z.object({ email: z.string().email(), source: z.string().optional() });

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown';
  const rl = await rateLimit({ key: `newsletter:${ip}`, limit: 5, windowSec: 600 });
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 });

  const contentType = req.headers.get('content-type') ?? '';
  const raw = contentType.includes('application/json')
    ? await req.json().catch(() => null)
    : Object.fromEntries(await req.formData());

  const parsed = schema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: 'Enter a valid email' }, { status: 400 });

  await prisma.newsletter.upsert({
    where: { email: parsed.data.email },
    create: { email: parsed.data.email, source: parsed.data.source ?? 'footer' },
    update: { subscribed: true },
  });

  // For form POSTs, redirect back
  if (!contentType.includes('application/json')) {
    return NextResponse.redirect(new URL('/?subscribed=1', req.url));
  }
  return NextResponse.json({ ok: true });
}
