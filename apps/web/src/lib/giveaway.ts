import { Prisma } from '@prisma/client';
import { prisma } from './db';

/**
 * #WearPyar monthly photo contest.
 *
 * Each calendar month (India time) is one giveaway. Its row is created on first
 * use with default copy; staff change the prize and text from /admin/giveaway.
 * Entries close when the month ends. Staff then mark the winner(s) and announce:
 * winners get a "you won" email, everyone else the GIVEAWAY100 thank-you coupon.
 */

export const GIVEAWAY_HASHTAG = '#WearPyar';
export const CONSOLATION_CODE = 'GIVEAWAY100';
export const CONSOLATION_AMOUNT = 100;

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** "2027-01" for the month a moment falls in, in India time. */
export function monthKey(at: Date = new Date()): string {
  const ist = new Date(at.getTime() + IST_OFFSET_MS);
  return `${ist.getUTCFullYear()}-${String(ist.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function isMonthKey(s: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
}

/** Start (inclusive) and end (exclusive) of a month key, as real instants. */
export function monthRange(key: string): { start: Date; end: Date } {
  const [y, m] = key.split('-').map(Number);
  return {
    start: new Date(Date.UTC(y, m - 1, 1) - IST_OFFSET_MS),
    end: new Date(Date.UTC(y, m, 1) - IST_OFFSET_MS),
  };
}

/** "January 2027" */
export function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/** Last day of the month, e.g. "31 January 2027". */
export function closingDateLabel(key: string): string {
  const { end } = monthRange(key);
  return new Date(end.getTime() - 1).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
}

export function isOpen(key: string, now: Date = new Date()): boolean {
  const { start, end } = monthRange(key);
  return now >= start && now < end;
}

/** Get this month's giveaway (or the given month's), creating it with default copy if needed. */
export async function ensureGiveaway(key: string = monthKey()) {
  const existing = await prisma.giveaway.findUnique({ where: { month: key } });
  if (existing) return existing;
  try {
    return await prisma.giveaway.create({
      data: {
        month: key,
        title: `${GIVEAWAY_HASHTAG} ${monthLabel(key)}`,
        prize: 'A PYAR outfit of your choice',
        description:
          'Show us how you style your PYAR piece. Upload your best photo — the most stylish, creative look of the month wins.',
      },
    });
  } catch (err) {
    // Two requests raced to create the month — use the one that won.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      return prisma.giveaway.findUniqueOrThrow({ where: { month: key } });
    }
    throw err;
  }
}

/**
 * Make sure the GIVEAWAY100 coupon exists (₹100 off, once per customer).
 * Only creates it — never overwrites changes staff made on the Coupons page.
 */
export async function ensureConsolationCoupon() {
  await prisma.coupon.upsert({
    where: { code: CONSOLATION_CODE },
    update: {},
    create: {
      code: CONSOLATION_CODE,
      title: `${GIVEAWAY_HASHTAG} thank-you — ₹${CONSOLATION_AMOUNT} off`,
      type: 'FIXED',
      value: CONSOLATION_AMOUNT,
      perUserLimit: 1,
      active: true,
    },
  });
}
