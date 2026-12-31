import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { buildMediaKey, putObject } from '@/lib/s3';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const MAX_BYTES = 8 * 1024 * 1024; // 8 MB
const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']);
const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/gif': 'gif',
};

/** Public feedback intake — no login. Offline shoppers reference the dress
 * code(s) they bought, leave feedback and optionally attach a photo. */
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: 'Invalid submission' }, { status: 400 });

  const name = String(form.get('name') ?? '').trim().slice(0, 120);
  const body = String(form.get('body') ?? '').trim();
  const codesRaw = String(form.get('dressCodes') ?? '');
  const dressCodes = Array.from(
    new Set(
      codesRaw
        .split(/[\n,]/)
        .map((c) => c.trim().toUpperCase())
        .filter(Boolean),
    ),
  ).slice(0, 20);

  if (dressCodes.length === 0) {
    return NextResponse.json({ error: 'Please enter at least one dress code.' }, { status: 400 });
  }
  if (body.length < 5) {
    return NextResponse.json({ error: 'Please share a little more feedback.' }, { status: 400 });
  }
  if (body.length > 2000) {
    return NextResponse.json({ error: 'Feedback is too long (2000 characters max).' }, { status: 400 });
  }

  // Optional photo.
  let photoUrl: string | null = null;
  const file = form.get('photo');
  if (file instanceof File && file.size > 0) {
    if (!ALLOWED.has(file.type)) {
      return NextResponse.json({ error: 'Photo must be a JPG, PNG, WebP, AVIF or GIF image.' }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: 'Photo is larger than 8 MB.' }, { status: 400 });
    }
    try {
      const ext = EXT[file.type] ?? 'jpg';
      const key = buildMediaKey({ folder: 'feedback', filename: `photo.${ext}` });
      const bytes = Buffer.from(await file.arrayBuffer());
      const { publicUrl } = await putObject({ key, body: bytes, contentType: file.type });
      photoUrl = publicUrl;
    } catch {
      return NextResponse.json({ error: 'Could not upload the photo. Try again without it.' }, { status: 500 });
    }
  }

  await prisma.feedback.create({
    data: { name: name || null, dressCodes, body, photoUrl },
  });
  revalidatePath('/', 'layout'); // product pages for these dress codes

  return NextResponse.json({ ok: true });
}
