'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { buildMediaKey, putObject } from '@/lib/s3';
import { InstagramError, disconnect, getMedia, imageUrlsOf, saveToken } from '@/lib/instagram';

async function requireStaff() {
  const session = await getServerSession(authOptions);
  if (!session?.user || !['ADMIN', 'SUPERADMIN', 'STAFF'].includes(session.user.role)) throw new Error('Not allowed');
}

const errParam = (err: unknown) =>
  encodeURIComponent((err instanceof Error ? err.message : 'Something went wrong').slice(0, 200));

export async function connectInstagram(form: FormData) {
  await requireStaff();
  const token = z.string().trim().min(20).max(2000).safeParse(form.get('token'));
  if (!token.success) redirect('/admin/instagram?error=' + encodeURIComponent('Paste the full access token.'));
  let username: string;
  try {
    username = await saveToken(token.data);
  } catch (err) {
    redirect('/admin/instagram?error=' + errParam(err));
  }
  revalidatePath('/admin/instagram');
  redirect('/admin/instagram?connected=' + encodeURIComponent(username));
}

export async function disconnectInstagram() {
  await requireStaff();
  await disconnect();
  revalidatePath('/admin/instagram');
  redirect('/admin/instagram');
}

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic' };

/** Download an Instagram image and store it on our S3 (their links expire). */
async function rehost(url: string): Promise<string> {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Could not download a photo from Instagram (${res.status}).`);
  const type = (res.headers.get('content-type') ?? 'image/jpeg').split(';')[0].trim();
  if (!type.startsWith('image/')) throw new Error('Instagram returned something that is not an image.');
  const body = Buffer.from(await res.arrayBuffer());
  if (body.length > 15 * 1024 * 1024) throw new Error('A photo is larger than 15 MB.');
  const key = buildMediaKey({ folder: 'products', filename: `instagram.${EXT[type] ?? 'jpg'}` });
  return (await putObject({ key, body, contentType: type })).publicUrl;
}

/**
 * Copy a post's photos to our storage, remember the post, and open the New
 * product form pre-filled from it. Re-importing a post that isn't a product
 * yet reuses the photos already copied.
 */
export async function importInstagramPost(form: FormData) {
  await requireStaff();
  const mediaId = z.string().regex(/^\d+$/).parse(form.get('mediaId'));

  const existing = await prisma.instagramImport.findUnique({ where: { mediaId } });
  if (existing?.productId) redirect(`/admin/products/${existing.productId}`);

  if (!existing || existing.imageUrls.length === 0) {
    try {
      const media = await getMedia(mediaId);
      const sources = imageUrlsOf(media);
      if (sources.length === 0) throw new InstagramError('This post has no photos to import.');
      const imageUrls = await Promise.all(sources.map(rehost));
      await prisma.instagramImport.upsert({
        where: { mediaId },
        create: { mediaId, permalink: media.permalink ?? null, caption: media.caption ?? null, imageUrls },
        update: { permalink: media.permalink ?? null, caption: media.caption ?? null, imageUrls },
      });
    } catch (err) {
      console.error('[instagram] import failed', err);
      redirect('/admin/instagram?error=' + errParam(err));
    }
  }
  redirect(`/admin/products/new?ig=${mediaId}`);
}
