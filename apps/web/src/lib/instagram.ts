import { prisma } from './db';
import { DRESS_TYPES } from './brand';

/**
 * Instagram API with Instagram Login (Business / Creator accounts).
 * https://developers.facebook.com/docs/instagram-platform
 *
 * The access token is pasted once in /admin/instagram and stored in the
 * IntegrationToken table (so it can be refreshed without a redeploy). Long-lived
 * tokens last ~60 days; we refresh whenever the admin page is used and the
 * token is more than a day old, which keeps it alive as long as someone opens
 * the page at least every ~2 months.
 */

const GRAPH = 'https://graph.instagram.com';
const TOKEN_KEY = 'instagram';
const DAY = 86_400_000;

export class InstagramError extends Error {
  constructor(message: string, readonly code?: number) {
    super(message);
  }
  /** Token missing, expired or revoked — the admin must reconnect. */
  get needsReconnect() {
    return this.code === 190 || this.code === -1;
  }
}

export interface IgProfile {
  username: string;
  accountType?: string;
  mediaCount?: number;
}

export interface IgMedia {
  id: string;
  caption?: string;
  media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM';
  media_url?: string;
  thumbnail_url?: string;
  permalink?: string;
  timestamp?: string;
  children?: { data: { id: string; media_type: string; media_url?: string; thumbnail_url?: string }[] };
}

async function call<T>(path: string, params: Record<string, string>, token: string): Promise<T> {
  const url = new URL(path.startsWith('http') ? path : `${GRAPH}${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set('access_token', token);
  const res = await fetch(url, { cache: 'no-store' });
  const json = (await res.json().catch(() => ({}))) as { error?: { message?: string; code?: number } } & T;
  if (!res.ok || json.error) {
    throw new InstagramError(json.error?.message ?? `Instagram request failed (${res.status})`, json.error?.code);
  }
  return json;
}

/** The stored token, refreshed first if it is more than a day old. */
async function getToken(): Promise<string> {
  const row = await prisma.integrationToken.findUnique({ where: { key: TOKEN_KEY } });
  if (!row) throw new InstagramError('Instagram is not connected yet.', -1);
  if (row.expiresAt && row.expiresAt.getTime() < Date.now()) {
    throw new InstagramError('The Instagram connection has expired. Paste a new access token.', 190);
  }
  if (Date.now() - row.refreshedAt.getTime() > DAY) {
    try {
      const r = await call<{ access_token: string; expires_in?: number }>(
        '/refresh_access_token',
        { grant_type: 'ig_refresh_token' },
        row.token,
      );
      await prisma.integrationToken.update({
        where: { key: TOKEN_KEY },
        data: {
          token: r.access_token,
          refreshedAt: new Date(),
          expiresAt: new Date(Date.now() + (r.expires_in ?? 60 * 86_400) * 1000),
        },
      });
      return r.access_token;
    } catch (err) {
      // A refresh failure isn't fatal while the current token still works.
      console.error('[instagram] token refresh failed', err);
    }
  }
  return row.token;
}

export async function getConnection() {
  return prisma.integrationToken.findUnique({
    where: { key: TOKEN_KEY },
    select: { accountName: true, expiresAt: true, refreshedAt: true },
  });
}

/** Validate a pasted token against Instagram and store it. Returns the username. */
export async function saveToken(token: string): Promise<string> {
  const me = await call<{ username?: string }>('/me', { fields: 'user_id,username' }, token);
  if (!me.username) throw new InstagramError('That token did not return an Instagram account.');
  await prisma.integrationToken.upsert({
    where: { key: TOKEN_KEY },
    create: { key: TOKEN_KEY, token, accountName: me.username, refreshedAt: new Date(), expiresAt: new Date(Date.now() + 60 * DAY) },
    update: { token, accountName: me.username, refreshedAt: new Date(), expiresAt: new Date(Date.now() + 60 * DAY) },
  });
  return me.username;
}

export async function disconnect() {
  await prisma.integrationToken.deleteMany({ where: { key: TOKEN_KEY } });
}

export async function getProfile(): Promise<IgProfile> {
  const me = await call<{ username: string; account_type?: string; media_count?: number }>(
    '/me',
    { fields: 'user_id,username,account_type,media_count' },
    await getToken(),
  );
  return { username: me.username, accountType: me.account_type, mediaCount: me.media_count };
}

const MEDIA_FIELDS = 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp';

export async function listMedia(after?: string): Promise<{ items: IgMedia[]; next?: string }> {
  const params: Record<string, string> = { fields: MEDIA_FIELDS, limit: '24' };
  if (after) params.after = after;
  const r = await call<{ data: IgMedia[]; paging?: { cursors?: { after?: string }; next?: string } }>(
    '/me/media',
    params,
    await getToken(),
  );
  return { items: r.data ?? [], next: r.paging?.next ? r.paging.cursors?.after : undefined };
}

export async function getMedia(id: string): Promise<IgMedia> {
  if (!/^\d+$/.test(id)) throw new InstagramError('Invalid post id.');
  return call<IgMedia>(
    `/${id}`,
    { fields: `${MEDIA_FIELDS},children{media_type,media_url,thumbnail_url}` },
    await getToken(),
  );
}

/** Photo URLs for a post, in order (videos contribute their cover image). */
export function imageUrlsOf(m: IgMedia): string[] {
  const pick = (x: { media_type: string; media_url?: string; thumbnail_url?: string }) =>
    x.media_type === 'VIDEO' ? x.thumbnail_url : x.media_url;
  const list = m.media_type === 'CAROUSEL_ALBUM' && m.children?.data?.length ? m.children.data.map(pick) : [pick(m)];
  return list.filter((u): u is string => Boolean(u)).slice(0, 10);
}

// ---------------------------------------------------------------------------
// Caption → product field suggestions (staff review everything before saving)
// ---------------------------------------------------------------------------

const EMOJI = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu;

function cleanLine(s: string) {
  return s.replace(EMOJI, '').replace(/[#@][\p{L}\p{N}_.]+/gu, '').replace(/\s+/g, ' ').trim();
}

export function suggestTitle(caption = ''): string {
  const line = caption.split('\n').map(cleanLine).find((l) => l.length >= 3) ?? '';
  const stripped = line
    .replace(/(?:₹|rs\.?|inr)\s*[0-9][0-9,]*(?:\.\d+)?(?:\s*\/-|\s+only\b)?/gi, '')
    .replace(/\s+/g, ' ')
    .replace(/[\s|,:–-]+$/, '')
    .trim();
  if (stripped.length <= 80) return stripped;
  return `${stripped.slice(0, 80).replace(/\s+\S*$/, '')}…`;
}

export function suggestDescription(caption = ''): string {
  return caption
    .split('\n')
    .map((l) => l.replace(EMOJI, '').replace(/[ \t]{2,}/g, ' ').trim())
    .filter((l) => !/^([#@][\p{L}\p{N}_.]+\s*)+$/u.test(l)) // drop hashtag-only lines
    .filter((l) => !/^[.·•_-]$/.test(l)) // Instagram "." spacer lines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, 5000);
}

export function suggestPrice(caption = ''): number | undefined {
  const m = caption.match(/(?:₹|rs\.?|inr)\s*([0-9][0-9,]*)/i);
  const n = m ? Number(m[1].replace(/,/g, '')) : NaN;
  return Number.isFinite(n) && n > 0 && n <= 1_000_000 ? Math.round(n) : undefined;
}

const TYPE_WORDS: Record<string, RegExp> = {
  'co-ord-sets': /\bco-?ord/i,
  anarkalis: /\banarkali/i,
  lehengas: /\blehe?nga/i,
  sarees: /\bsar(?:ee|i)\b/i,
  'kurta-sets': /\bkurt[ai]/i,
  dresses: /\bdress|\bgown/i,
};

export function suggestDressType(caption = ''): string | undefined {
  const hit = Object.entries(TYPE_WORDS).find(([, re]) => re.test(caption))?.[0];
  return DRESS_TYPES.some((d) => d.handle === hit) ? hit : undefined;
}
