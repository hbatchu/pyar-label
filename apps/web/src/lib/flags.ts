import { cache } from 'react';
import { prisma } from './db';

/**
 * Feature-flag registry. Every flag the app understands is declared here with a
 * human label, a description and a launch default. A row in the FeatureFlag
 * table overrides the default; a missing row means "use the default". New flags
 * are added here — no migration needed to introduce one.
 */
export type FlagKey = 'loyalty' | 'wishlist_alerts' | 'recently_viewed';

export interface FlagDef {
  key: FlagKey;
  label: string;
  description: string;
  default: boolean;
}

export const FLAGS: FlagDef[] = [
  {
    key: 'loyalty',
    label: 'Pyar Points (loyalty)',
    description:
      'Customers earn points on paid orders (2 points per ₹100) and redeem them at checkout (1 point = ₹1, up to 20% of an order).',
    default: false,
  },
  {
    key: 'wishlist_alerts',
    label: 'Wishlist alerts',
    description:
      'Email (and SMS, when configured) customers when a saved item comes back in stock or drops in price.',
    default: true,
  },
  {
    key: 'recently_viewed',
    label: 'Recently viewed',
    description: 'Show each visitor a strip of products they recently looked at, on the home and product pages.',
    default: true,
  },
];

const DEFAULTS = Object.fromEntries(FLAGS.map((f) => [f.key, f.default])) as Record<FlagKey, boolean>;

/** All flags resolved to their effective on/off state (DB overrides defaults). Cached per request. */
export const getFlags = cache(async (): Promise<Record<FlagKey, boolean>> => {
  const resolved = { ...DEFAULTS };
  try {
    const rows = await prisma.featureFlag.findMany();
    for (const row of rows) {
      if (row.key in resolved) resolved[row.key as FlagKey] = row.enabled;
    }
  } catch (err) {
    // If the table is unreachable, fall back to safe defaults rather than erroring the page.
    console.error('[flags] could not read FeatureFlag table; using defaults', err);
  }
  return resolved;
});

/** Convenience single-flag check. */
export async function isFlagEnabled(key: FlagKey): Promise<boolean> {
  return (await getFlags())[key];
}

/** Flags with their definitions, for the admin management page. */
export async function getFlagsWithDefs(): Promise<(FlagDef & { enabled: boolean })[]> {
  const resolved = await getFlags();
  return FLAGS.map((f) => ({ ...f, enabled: resolved[f.key] }));
}
