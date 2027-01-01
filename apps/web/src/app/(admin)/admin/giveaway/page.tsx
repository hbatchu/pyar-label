import Link from 'next/link';
import { prisma } from '@/lib/db';
import { Button } from '@/components/ui/button';
import { INSTAGRAM_HANDLE } from '@/lib/brand';
import {
  CONSOLATION_CODE,
  closingDateLabel,
  ensureConsolationCoupon,
  ensureGiveaway,
  isMonthKey,
  isOpen,
  monthKey,
  monthLabel,
} from '@/lib/giveaway';
import { announceGiveaway, deleteEntry, saveGiveaway, toggleEntryApproved, toggleEntryWinner } from './actions';

export const dynamic = 'force-dynamic';

const field = 'mt-1 block w-full border border-ivory-400 bg-white px-3 py-2 text-sm focus:border-maroon-600 focus:outline-none';
const labelCls = 'block text-sm font-medium text-ink-800';

type SP = { month?: string; sent?: string; failed?: string; error?: string };

export default async function AdminGiveawayPage({ searchParams }: { searchParams: SP }) {
  const current = monthKey();
  const key = searchParams.month && isMonthKey(searchParams.month) ? searchParams.month : current;
  await ensureGiveaway(current);
  await ensureConsolationCoupon();

  const giveaway = await prisma.giveaway.findUnique({
    where: { month: key },
    include: { entries: { orderBy: { createdAt: 'desc' } } },
  });
  const months = await prisma.giveaway.findMany({
    orderBy: { month: 'desc' },
    select: { month: true, announcedAt: true, _count: { select: { entries: true } } },
  });
  const coupon = await prisma.coupon.findUnique({ where: { code: CONSOLATION_CODE } });

  const entries = giveaway?.entries ?? [];
  const winners = entries.filter((e) => e.winner);
  const pendingEmails = entries.filter((e) => !e.notifiedAt).length;
  const open = isOpen(key);

  return (
    <div className="max-w-6xl space-y-8">
      <div>
        <h1 className="font-display text-3xl text-maroon-600">#WearPyar giveaway</h1>
        <p className="mt-1 text-sm text-ink-600">
          A new contest opens automatically every month on{' '}
          <Link href="/giveaway" target="_blank" className="font-medium text-maroon-600 underline">/giveaway</Link>. Approve photos to
          show them in the public gallery, mark the winner(s), then announce once the month has closed.
        </p>
        <p className="mt-2 border-l-4 border-gold-400 bg-gold-50 px-3 py-2 text-sm text-ink-800">
          Entrants must follow <span className="font-medium">@{INSTAGRAM_HANDLE}</span>. Instagram doesn&rsquo;t let websites check this
          automatically, so before making someone a winner, open <span className="font-medium">Check follow</span> on their entry and confirm
          they follow you (their profile shows &ldquo;Follows you&rdquo; when viewed from the PYAR Instagram account).
        </p>
      </div>

      {/* Month picker */}
      <nav className="flex flex-wrap gap-2">
        {months.map((m) => (
          <Link
            key={m.month}
            href={`/admin/giveaway?month=${m.month}`}
            className={`rounded-full border px-3 py-1.5 text-sm ${
              m.month === key ? 'border-maroon-600 bg-maroon-600 text-ivory-100' : 'border-ivory-400 bg-white text-ink-800 hover:border-maroon-600'
            }`}
          >
            {monthLabel(m.month)} · {m._count.entries}
            {m.month === current ? ' · open' : m.announcedAt ? ' · announced' : ''}
          </Link>
        ))}
      </nav>

      {searchParams.sent != null && (
        <p role="status" className="border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-800">
          Results announced — {searchParams.sent} email{searchParams.sent === '1' ? '' : 's'} sent
          {Number(searchParams.failed) > 0 && (
            <span className="text-red-700"> · {searchParams.failed} failed. Click “Announce” again to retry just those.</span>
          )}
        </p>
      )}
      {searchParams.error === 'open' && (
        <p role="alert" className="border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">This month is still open — announce after it closes.</p>
      )}
      {searchParams.error === 'nowinner' && (
        <p role="alert" className="border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">Mark at least one winner before announcing.</p>
      )}

      {!giveaway ? (
        <p className="text-ink-600">No contest for {monthLabel(key)}.</p>
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
            {/* Settings */}
            <form action={saveGiveaway} className="space-y-4 border border-ivory-300 bg-ivory-50 p-5">
              <input type="hidden" name="id" value={giveaway.id} />
              <h2 className="font-display text-xl text-ink-900">{monthLabel(key)} — page text</h2>
              <label className={labelCls}>
                Title
                <input name="title" required minLength={3} maxLength={120} defaultValue={giveaway.title} className={field} />
              </label>
              <label className={labelCls}>
                Prize
                <input name="prize" required minLength={3} maxLength={200} defaultValue={giveaway.prize} className={field} />
              </label>
              <label className={labelCls}>
                Description
                <textarea name="description" rows={3} maxLength={1000} defaultValue={giveaway.description ?? ''} className={field} />
              </label>
              <Button type="submit" variant="primary" size="sm">Save</Button>
            </form>

            {/* Announce */}
            <div className="space-y-3 border border-ivory-300 bg-white p-5 text-sm">
              <h2 className="font-display text-xl text-ink-900">Results</h2>
              <dl className="grid grid-cols-2 gap-y-1 text-ink-700">
                <dt>Entries</dt><dd className="text-right font-medium text-ink-900">{entries.length}</dd>
                <dt>In gallery</dt><dd className="text-right font-medium text-ink-900">{entries.filter((e) => e.approved).length}</dd>
                <dt>Winners</dt><dd className="text-right font-medium text-ink-900">{winners.length}</dd>
                <dt>Closes</dt><dd className="text-right font-medium text-ink-900">{closingDateLabel(key)}</dd>
              </dl>
              {giveaway.announcedAt && (
                <p className="text-green-700">Announced {giveaway.announcedAt.toLocaleDateString('en-IN', { dateStyle: 'medium' })}.</p>
              )}
              {open ? (
                <p className="text-ink-600">Still open. You can pick winners now; announcing unlocks after {closingDateLabel(key)}.</p>
              ) : pendingEmails > 0 ? (
                <form action={announceGiveaway} className="space-y-2">
                  <input type="hidden" name="id" value={giveaway.id} />
                  <p className="text-ink-600">
                    Emails {winners.filter((w) => !w.notifiedAt).length} winner(s) and sends {CONSOLATION_CODE} to{' '}
                    {entries.filter((e) => !e.winner && !e.notifiedAt).length} other entrant(s). Each person is emailed once.
                  </p>
                  <Button type="submit" variant="primary" size="sm" disabled={winners.length === 0}>
                    Announce results &amp; send emails
                  </Button>
                </form>
              ) : entries.length > 0 ? (
                <p className="text-ink-600">Everyone has been emailed.</p>
              ) : null}
              <p className="border-t border-ivory-300 pt-3 text-xs text-ink-600">
                Thank-you code <span className="font-mono font-semibold text-maroon-600">{CONSOLATION_CODE}</span>:{' '}
                {coupon ? (
                  <>
                    ₹{Number(coupon.value)} off, {coupon.perUserLimit ? `${coupon.perUserLimit}× per customer` : 'no per-customer limit'},{' '}
                    {coupon.active ? <span className="text-green-700">active</span> : <span className="text-red-700">switched off</span>}. Edit it on{' '}
                    <Link href="/admin/coupons" className="underline">Coupons</Link>.
                  </>
                ) : (
                  'not set up yet.'
                )}
              </p>
            </div>
          </div>

          {/* Entries */}
          {entries.length === 0 ? (
            <p className="text-ink-600">No entries for {monthLabel(key)} yet.</p>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {entries.map((e) => (
                <li
                  key={e.id}
                  className={`flex gap-4 border p-4 ${e.winner ? 'border-gold-400 bg-gold-50' : e.approved ? 'border-ivory-300 bg-ivory-50' : 'border-ivory-300 bg-white'}`}
                >
                  <a href={e.photoUrl} target="_blank" rel="noopener noreferrer" className="h-36 w-28 flex-shrink-0 overflow-hidden border border-ivory-300 bg-ivory-200">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={e.photoUrl} alt={`Entry by ${e.name}`} className="h-full w-full object-cover" />
                  </a>
                  <div className="min-w-0 flex-1 text-sm">
                    <div className="mb-1 flex flex-wrap gap-1.5">
                      {e.winner && <span className="rounded-full bg-maroon-600 px-2 py-0.5 text-xs font-semibold text-ivory-100">Winner</span>}
                      {e.approved ? (
                        <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-800">In gallery</span>
                      ) : (
                        <span className="rounded-full bg-ivory-300 px-2 py-0.5 text-xs text-ink-700">Not shown</span>
                      )}
                      {e.notifiedAt && <span className="rounded-full bg-ivory-300 px-2 py-0.5 text-xs text-ink-700">Emailed</span>}
                      {e.userId ? (
                        <span className="rounded-full bg-ivory-300 px-2 py-0.5 text-xs text-ink-700">Signed-in account</span>
                      ) : (
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-800">No account</span>
                      )}
                      {e.followsInstagram ? (
                        <span className="rounded-full bg-ivory-300 px-2 py-0.5 text-xs text-ink-700">Says they follow</span>
                      ) : (
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-800">Follow not confirmed</span>
                      )}
                    </div>
                    <p className="font-medium text-ink-900">{e.name}</p>
                    <p className="truncate text-ink-700">{e.email}</p>
                    {e.phone && <p className="text-ink-700">{e.phone}</p>}
                    {e.instagram && (
                      <p>
                        <a href={`https://www.instagram.com/${e.instagram}/`} target="_blank" rel="noopener noreferrer" className="text-maroon-600 underline">
                          @{e.instagram}
                        </a>
                        <a href={`https://www.instagram.com/${e.instagram}/`} target="_blank" rel="noopener noreferrer" className="ml-2 rounded border border-maroon-600 px-1.5 py-0.5 text-xs font-medium text-maroon-600 hover:bg-maroon-600 hover:text-ivory-100">
                          Check follow
                        </a>
                      </p>
                    )}
                    {e.caption && <p className="mt-1 line-clamp-3 text-ink-700">{e.caption}</p>}
                    <p className="mt-1 text-xs text-ink-500">
                      {e.createdAt.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })}
                      {e.marketing && ' · wants offers'}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      <form action={toggleEntryApproved}>
                        <input type="hidden" name="id" value={e.id} />
                        <Button type="submit" variant="ghost" size="sm">{e.approved ? 'Hide' : 'Approve'}</Button>
                      </form>
                      {!e.notifiedAt && (
                        <form action={toggleEntryWinner}>
                          <input type="hidden" name="id" value={e.id} />
                          <Button type="submit" variant="ghost" size="sm">{e.winner ? 'Remove winner' : 'Make winner'}</Button>
                        </form>
                      )}
                      <form action={deleteEntry}>
                        <input type="hidden" name="id" value={e.id} />
                        <Button type="submit" variant="ghost" size="sm" className="text-red-600">Delete</Button>
                      </form>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
