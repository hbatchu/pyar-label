import { NextResponse } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { INSTAGRAM_HANDLE } from '@/lib/brand';
import { prisma } from '@/lib/db';
import { buildMediaKey, putObject } from '@/lib/s3';
import { sendEmailAsync } from '@/lib/email';
import { ensureGiveaway, monthKey, monthLabel } from '@/lib/giveaway';
import { renderGiveawayEntryEmail } from '@/lib/emails/giveaway';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const MAX_BYTES = 8 * 1024 * 1024; // 8 MB
const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
};

const schema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(80),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address.').max(160),
  phone: z
    .string()
    .trim()
    .transform((s) => s.replace(/[\s-]/g, '').replace(/^(\+91|91)(?=\d{10}$)/, ''))
    .refine((s) => s === '' || /^[6-9]\d{9}$/.test(s), 'Please enter a valid 10-digit mobile number.')
    .optional(),
  instagram: z
    .string()
    .trim()
    .transform((s) => s.replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?#].*$/, ''))
    .refine((s) => s !== '', 'Please enter your Instagram handle.')
    .refine((s) => /^[A-Za-z0-9._]{1,30}$/.test(s), 'That Instagram handle doesn’t look right.'),
  caption: z.string().trim().max(500, 'Keep your caption under 500 characters.').optional(),
});

/**
 * #WearPyar entry. Requires a signed-in PYAR account and an Instagram handle,
 * and the entrant must confirm they follow our Instagram (Instagram offers no
 * way to check this automatically, so staff verify before picking winners).
 * One entry per account (and per email) each month; photo required. Entries
 * join the public gallery only after staff approve them.
 */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: 'Please sign in to enter the contest.' }, { status: 401 });

  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: 'Invalid submission.' }, { status: 400 });

  if (form.get('follows') !== 'on') {
    return NextResponse.json({ error: `Please follow @${INSTAGRAM_HANDLE} on Instagram to enter.` }, { status: 400 });
  }

  if (form.get('rules') !== 'on') {
    return NextResponse.json({ error: 'Please confirm you are 18+ and agree to the contest rules.' }, { status: 400 });
  }

  const parsed = schema.safeParse({
    name: form.get('name') ?? '',
    email: form.get('email') ?? '',
    phone: form.get('phone') ?? '',
    instagram: form.get('instagram') ?? '',
    caption: form.get('caption') ?? '',
  });
  if (!parsed.success) return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  const data = parsed.data;

  const file = form.get('photo');
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: 'Please add a photo of your PYAR look.' }, { status: 400 });
  }
  if (!EXT[file.type]) {
    return NextResponse.json({ error: 'Photo must be a JPG, PNG, WebP or AVIF image.' }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'Photo is larger than 8 MB.' }, { status: 400 });
  }

  const key = monthKey();
  const giveaway = await ensureGiveaway(key);

  // Check before uploading so repeat entrants don't leave orphaned photos.
  const already = await prisma.giveawayEntry.findFirst({
    where: { giveawayId: giveaway.id, OR: [{ userId }, { email: data.email }] },
    select: { id: true },
  });
  if (already) {
    return NextResponse.json(
      { error: `You have already entered the ${monthLabel(key)} contest — one entry per person each month.` },
      { status: 409 },
    );
  }

  let photoUrl: string;
  try {
    const objectKey = buildMediaKey({ folder: 'giveaway', filename: `photo.${EXT[file.type]}` });
    const { publicUrl } = await putObject({
      key: objectKey,
      body: Buffer.from(await file.arrayBuffer()),
      contentType: file.type,
    });
    photoUrl = publicUrl;
  } catch {
    return NextResponse.json({ error: 'Could not upload your photo. Please try again.' }, { status: 500 });
  }

  try {
    await prisma.giveawayEntry.create({
      data: {
        giveawayId: giveaway.id,
        userId,
        name: data.name,
        email: data.email,
        phone: data.phone || null,
        instagram: data.instagram,
        followsInstagram: true,
        caption: data.caption || null,
        photoUrl,
        marketing: form.get('marketing') === 'on',
      },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      return NextResponse.json({ error: 'You have already entered this month.' }, { status: 409 });
    }
    throw err;
  }

  sendEmailAsync({
    to: data.email,
    subject: `You're in! Your ${monthLabel(key)} #WearPyar entry`,
    html: renderGiveawayEntryEmail({ name: data.name, month: key, prize: giveaway.prize }),
  });

  return NextResponse.json({ ok: true });
}
