import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import crypto from 'node:crypto';

const s3 = new S3Client({ region: process.env.AWS_REGION ?? 'ap-south-1' });

const BUCKET = process.env.S3_BUCKET ?? '';
const PUBLIC_BASE = process.env.S3_PUBLIC_BASE_URL ?? '';

/** Signed URL for direct browser upload (PUT). Keeps the server tiny. */
export async function presignUpload(opts: {
  key: string;
  contentType: string;
  maxBytes?: number;
}): Promise<{ uploadUrl: string; publicUrl: string; key: string }> {
  if (!BUCKET) throw new Error('S3_BUCKET not configured');
  const cmd = new PutObjectCommand({
    Bucket: BUCKET,
    Key: opts.key,
    ContentType: opts.contentType,
    CacheControl: 'public, max-age=31536000, immutable',
  });
  const uploadUrl = await getSignedUrl(s3, cmd, { expiresIn: 300 });
  return { uploadUrl, publicUrl: `${PUBLIC_BASE}/${opts.key}`, key: opts.key };
}

export async function deleteObject(key: string): Promise<void> {
  if (!BUCKET) throw new Error('S3_BUCKET not configured');
  await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
}

/** Upload bytes through the server (no browser CORS needed). Returns the public URL. */
export async function putObject(opts: {
  key: string;
  body: Buffer | Uint8Array;
  contentType: string;
}): Promise<{ publicUrl: string; key: string }> {
  if (!BUCKET) throw new Error('S3_BUCKET not configured');
  await s3.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: opts.key,
      Body: opts.body,
      ContentType: opts.contentType,
      CacheControl: 'public, max-age=31536000, immutable',
    }),
  );
  return { publicUrl: `${PUBLIC_BASE}/${opts.key}`, key: opts.key };
}

/** Namespaced object key: products/<uuid>/<random>-<name>.<ext> */
export function buildMediaKey(opts: { folder: 'products' | 'reviews' | 'banners' | 'feedback' | 'giveaway'; filename: string }) {
  const ext = (opts.filename.split('.').pop() ?? 'bin').toLowerCase();
  const id = crypto.randomUUID();
  return `${opts.folder}/${id}/${Date.now()}.${ext}`;
}
