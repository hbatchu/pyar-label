const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export const formatInr = (n: number | string): string =>
  inrFormatter.format(typeof n === 'string' ? Number(n) : n);

/** Every piece is shown at a ₹150 saving: MRP (struck) = selling price + 150. */
export const PRICE_MARKUP = 150;

export interface PriceDisplay {
  price: number;
  mrp: number;
  save: number;
  percent: number;
}

/** Selling price plus a struck-through MRP and the saving, for consistent price blocks. */
export function priceDisplay(price: number | string, compareAtPrice?: number | string | null): PriceDisplay {
  const p = typeof price === 'string' ? Number(price) : price;
  const compare = compareAtPrice == null ? 0 : Number(compareAtPrice);
  const mrp = Math.max(compare, p + PRICE_MARKUP);
  const save = Math.max(0, Math.round(mrp - p));
  const percent = mrp > 0 ? Math.round((save / mrp) * 100) : 0;
  return { price: p, mrp, save, percent };
}

export const formatDate = (d: Date | string): string =>
  new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).format(
    typeof d === 'string' ? new Date(d) : d,
  );

export const formatDateTime = (d: Date | string): string =>
  new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(typeof d === 'string' ? new Date(d) : d);

export const slugify = (s: string): string =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

/** Human order number PYR-YYYY-NNNNNN (zero-padded) */
export const nextOrderNumber = (counter: number): string =>
  `PYR-${new Date().getFullYear()}-${String(counter).padStart(6, '0')}`;
