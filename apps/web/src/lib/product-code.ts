/**
 * Human product codes, e.g. AR001. The two-letter prefix comes from the
 * garment type (its primary collection/category handle); the number runs
 * per prefix in the order pieces were added. Shown on the storefront and
 * searchable, so the mapping must stay stable.
 */
export const CODE_PREFIX: Record<string, string> = {
  'kurta-sets': 'KS',
  dresses: 'DR',
  'co-ord-sets': 'CO',
  anarkalis: 'AR',
  sarees: 'SR',
  lehengas: 'LH',
};

export const DEFAULT_PREFIX = 'PY';

export const prefixForHandle = (handle?: string | null): string =>
  (handle && CODE_PREFIX[handle]) || DEFAULT_PREFIX;

export const formatCode = (prefix: string, n: number): string => `${prefix}${String(n).padStart(3, '0')}`;

/** Parse the numeric part of a code with the given prefix, or null. */
export const codeNumber = (code: string | null | undefined, prefix: string): number | null => {
  if (!code) return null;
  const m = new RegExp(`^${prefix}(\\d+)$`).exec(code);
  return m ? Number(m[1]) : null;
};
