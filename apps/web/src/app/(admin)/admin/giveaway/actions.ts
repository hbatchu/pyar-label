'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { deleteObject } from '@/lib/s3';
import { sendEmail } from '@/lib/email';
import { SUPPORT_EMAIL } from '@/lib/legal';
import { CONSOLATION_AMOUNT, GIVEAWAY_HASHTAG, ensureConsolationCoupon, isOpen, monthLabel } from '@/lib/giveaway';
import { renderGiveawayThankYouEmail, renderGiveawayWinnerEmail } from '@/lib/emails/giveaway';

async function requireStaff() {
  const session = await getServerSession(authOptions);
  if (!session?.user || !['ADMIN', 'SUPERADMIN', 'STAFF'].includes(session.user.role)) throw new Error('Not allowed');
}

function refresh() {
  revalidatePath('/'); // home page teaser shows the prize
  revalidatePath('/giveaway');
  revalidatePath('/admin/giveaway');
}

const id = () => z.string().cuid();

const giveawaySchema = z.object({
  id: id(),
  title: z.string().trim().min(3).max(120),
  prize: z.string().trim().min(3).max(200),
  description: z.string().trim().max(1000).optional(),
});

export async function saveGiveaway(form: FormData) {
  await requireStaff();
  const data = giveawaySchema.parse(Object.fromEntries(form));
  await prisma.giveaway.update({
    where: { id: data.id },
    data: { title: data.title, prize: data.prize, description: data.description || null },
  });
  refresh();
}

export async function toggleEntryApproved(form: FormData) {
  await requireStaff();
  const entryId = id().parse(form.get('id'));
  const e = await prisma.giveawayEntry.findUniqueOrThrow({ where: { id: entryId }, select: { approved: true } });
  // Hiding a photo also removes it from the winners.
  await prisma.giveawayEntry.update({
    where: { id: entryId },
    data: e.approved ? { approved: false, winner: false } : { approved: true },
  });
  refresh();
}

export async function toggleEntryWinner(form: FormData) {
  await requireStaff();
  const entryId = id().parse(form.get('id'));
  const e = await prisma.giveawayEntry.findUniqueOrThrow({
    where: { id: entryId },
    select: { winner: true, notifiedAt: true },
  });
  if (e.notifiedAt) throw new Error('Results were already emailed to this entrant.');
  // A winner's photo is shown in the hall of fame, so winning implies approval.
  await prisma.giveawayEntry.update({
    where: { id: entryId },
    data: e.winner ? { winner: false } : { winner: true, approved: true },
  });
  refresh();
}

export async function deleteEntry(form: FormData) {
  await requireStaff();
  const entryId = id().parse(form.get('id'));
  const e = await prisma.giveawayEntry.delete({ where: { id: entryId }, select: { photoUrl: true } });
  // Best effort: remove the uploaded photo too.
  try {
    const key = new URL(e.photoUrl).pathname.replace(/^\//, '');
    if (key.startsWith('giveaway/')) await deleteObject(key);
  } catch (err) {
    console.error('[giveaway] could not delete photo', err);
  }
  refresh();
}

/**
 * Announce a closed month: email winners their prize news and every other
 * entrant the GIVEAWAY100 thank-you code. Idempotent — each entrant is emailed
 * once (notifiedAt), so running it again only reaches anyone not yet emailed
 * (e.g. after a send failure).
 */
export async function announceGiveaway(form: FormData) {
  await requireStaff();
  const giveaway = await prisma.giveaway.findUniqueOrThrow({
    where: { id: id().parse(form.get('id')) },
    include: { entries: { where: { notifiedAt: null } } },
  });
  const back = `/admin/giveaway?month=${giveaway.month}`;

  if (isOpen(giveaway.month)) redirect(`${back}&error=open`);
  const winnerCount = await prisma.giveawayEntry.count({ where: { giveawayId: giveaway.id, winner: true } });
  if (winnerCount === 0) redirect(`${back}&error=nowinner`);

  await ensureConsolationCoupon();
  const month = monthLabel(giveaway.month);
  let sent = 0;
  let failed = 0;

  // Small batches keep within the SES send rate.
  const queue = [...giveaway.entries];
  while (queue.length) {
    const batch = queue.splice(0, 8);
    const results = await Promise.allSettled(
      batch.map(async (e) => {
        await sendEmail(
          e.winner
            ? {
                to: e.email,
                replyTo: SUPPORT_EMAIL, // the email asks winners to reply with their address
                subject: `You won the ${month} ${GIVEAWAY_HASHTAG} contest!`,
                html: renderGiveawayWinnerEmail({ name: e.name, month: giveaway.month, prize: giveaway.prize }),
              }
            : {
                to: e.email,
                subject: `Thank you for entering ${GIVEAWAY_HASHTAG} — ₹${CONSOLATION_AMOUNT} off inside`,
                html: renderGiveawayThankYouEmail({ name: e.name, month: giveaway.month }),
              },
        );
        await prisma.giveawayEntry.update({ where: { id: e.id }, data: { notifiedAt: new Date() } });
      }),
    );
    results.forEach((r) => {
      if (r.status === 'fulfilled') sent++;
      else {
        failed++;
        console.error('[giveaway] announce email failed', r.reason);
      }
    });
    if (queue.length) await new Promise((r) => setTimeout(r, 700));
  }

  if (!giveaway.announcedAt) {
    await prisma.giveaway.update({ where: { id: giveaway.id }, data: { announcedAt: new Date() } });
  }
  refresh();
  redirect(`${back}&sent=${sent}&failed=${failed}`);
}
