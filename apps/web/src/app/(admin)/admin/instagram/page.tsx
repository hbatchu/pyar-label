import Link from 'next/link';
import { Images, PlayCircle } from 'lucide-react';
import { prisma } from '@/lib/db';
import { Button } from '@/components/ui/button';
import { PendingButton } from '@/components/admin/pending-button';
import { INSTAGRAM_HANDLE } from '@/lib/brand';
import { InstagramError, getConnection, getProfile, listMedia, type IgMedia, type IgProfile } from '@/lib/instagram';
import { connectInstagram, disconnectInstagram, importInstagramPost } from './actions';

export const dynamic = 'force-dynamic';

type SP = { after?: string; error?: string; connected?: string };

const field = 'mt-1 block w-full border border-ivory-400 bg-white px-3 py-2 font-mono text-xs focus:border-maroon-600 focus:outline-none';

export default async function AdminInstagramPage({ searchParams }: { searchParams: SP }) {
  const connection = await getConnection();

  let profile: IgProfile | null = null;
  let media: { items: IgMedia[]; next?: string } = { items: [] };
  let loadError: string | null = null;
  let needsReconnect = !connection;
  if (connection) {
    try {
      [profile, media] = await Promise.all([getProfile(), listMedia(searchParams.after)]);
    } catch (err) {
      loadError = err instanceof Error ? err.message : 'Could not reach Instagram.';
      needsReconnect = err instanceof InstagramError && err.needsReconnect;
    }
  }

  const imports = media.items.length
    ? await prisma.instagramImport.findMany({ where: { mediaId: { in: media.items.map((m) => m.id) } } })
    : [];
  const byId = new Map(imports.map((i) => [i.mediaId, i]));

  return (
    <div className="max-w-6xl space-y-8">
      <div>
        <h1 className="font-display text-3xl text-maroon-600">Instagram</h1>
        <p className="mt-1 text-sm text-ink-600">
          Turn your Instagram posts into products. Pick a post: its photos are copied to the shop and the New product form opens
          with the title, description and any price from the caption filled in. Add sizes, stock and the dress code, then save.
        </p>
      </div>

      {searchParams.connected && (
        <p role="status" className="border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-800">
          Connected to @{searchParams.connected}.
        </p>
      )}
      {(searchParams.error || loadError) && (
        <p role="alert" className="border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {searchParams.error ?? loadError}
        </p>
      )}

      {/* Connection */}
      {connection && !needsReconnect ? (
        <div className="flex flex-wrap items-center justify-between gap-4 border border-ivory-300 bg-ivory-50 p-5 text-sm">
          <div>
            <p className="font-medium text-ink-900">
              Connected to @{profile?.username ?? connection.accountName}
              {profile?.mediaCount != null && <span className="font-normal text-ink-600"> · {profile.mediaCount} posts</span>}
            </p>
            <p className="text-ink-600">
              The connection renews itself whenever this page is used
              {connection.expiresAt && <> — current access lasts until {connection.expiresAt.toLocaleDateString('en-IN', { dateStyle: 'medium' })}</>}.
              Open this page at least once a month to keep it active.
            </p>
          </div>
          <form action={disconnectInstagram}>
            <Button type="submit" variant="ghost" size="sm" className="text-red-600">Disconnect</Button>
          </form>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <form action={connectInstagram} className="space-y-3 border border-ivory-300 bg-ivory-50 p-5">
            <h2 className="font-display text-xl text-ink-900">{connection ? 'Reconnect Instagram' : 'Connect Instagram'}</h2>
            <label className="block text-sm font-medium text-ink-800">
              Access token
              <textarea name="token" required rows={4} autoComplete="off" spellCheck={false} placeholder="IGAA…" className={field} />
            </label>
            <Button type="submit" variant="primary" size="sm">Connect</Button>
            <p className="text-xs text-ink-500">The token is checked with Instagram, then stored securely on the server. It is never shown again.</p>
          </form>
          <div className="border border-ivory-300 bg-white p-5 text-sm text-ink-800">
            <h2 className="font-display text-xl text-ink-900">How to get the token (one time, ~10 minutes)</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5">
              <li>
                Go to <span className="font-medium">developers.facebook.com</span>, sign in with the Facebook account that manages
                @{INSTAGRAM_HANDLE}, and choose <span className="font-medium">My Apps → Create app</span>.
              </li>
              <li>Pick the use case for managing content on <span className="font-medium">Instagram</span>, app type <span className="font-medium">Business</span>, and name it &ldquo;PYAR website&rdquo;.</li>
              <li>
                In the app, open <span className="font-medium">Instagram → API setup with Instagram login</span>, then under{' '}
                <span className="font-medium">Generate access tokens</span> click <span className="font-medium">Add account</span> and log in
                as @{INSTAGRAM_HANDLE}. (If Instagram asks you to accept a tester invite, accept it in the Instagram app under Settings → Website permissions.)
              </li>
              <li>Click <span className="font-medium">Generate token</span> next to the account, copy it, and paste it here.</li>
            </ol>
            <p className="mt-3 text-xs text-ink-500">
              The app can stay in development mode — only your own account uses it. Meta sometimes renames these menus; the section is
              always under the Instagram product in your app.
            </p>
          </div>
        </div>
      )}

      {/* Posts */}
      {media.items.length > 0 && (
        <>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {media.items.map((m) => {
              const imp = byId.get(m.id);
              const thumb = m.media_type === 'VIDEO' ? m.thumbnail_url : m.media_url;
              return (
                <li key={m.id} className="flex flex-col border border-ivory-300 bg-white">
                  <a href={m.permalink} target="_blank" rel="noopener noreferrer" className="relative block aspect-square overflow-hidden bg-ivory-200">
                    {thumb && (
                      // Instagram CDN links are signed and short-lived, so no next/image caching here.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumb} alt="" loading="lazy" className="h-full w-full object-cover" />
                    )}
                    {m.media_type !== 'IMAGE' && (
                      <span className="absolute right-2 top-2 rounded-full bg-ink-900/70 p-1 text-white">
                        {m.media_type === 'VIDEO' ? <PlayCircle className="h-4 w-4" /> : <Images className="h-4 w-4" />}
                      </span>
                    )}
                  </a>
                  <div className="flex flex-1 flex-col p-3 text-xs">
                    <p className="line-clamp-3 flex-1 text-ink-700">{m.caption || <span className="italic text-ink-500">No caption</span>}</p>
                    {m.timestamp && (
                      <p className="mt-1 text-ink-500">{new Date(m.timestamp).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</p>
                    )}
                    <div className="mt-2">
                      {imp?.productId ? (
                        <Link href={`/admin/products/${imp.productId}`} className="font-medium text-green-700 hover:underline">
                          ✓ In the shop — view product
                        </Link>
                      ) : imp ? (
                        <Link href={`/admin/products/new?ig=${m.id}`} className="font-medium text-maroon-600 hover:underline">
                          Photos copied — finish product →
                        </Link>
                      ) : (
                        <form action={importInstagramPost}>
                          <input type="hidden" name="mediaId" value={m.id} />
                          <PendingButton pendingLabel="Copying photos…" className="w-full">Create product</PendingButton>
                        </form>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="flex justify-between text-sm">
            {searchParams.after ? <Link href="/admin/instagram" className="text-maroon-600 hover:underline">← Latest posts</Link> : <span />}
            {media.next && (
              <Link href={`/admin/instagram?after=${encodeURIComponent(media.next)}`} className="text-maroon-600 hover:underline">
                Older posts →
              </Link>
            )}
          </div>
        </>
      )}
      {connection && !loadError && media.items.length === 0 && <p className="text-ink-600">No posts found on this account.</p>}
    </div>
  );
}
