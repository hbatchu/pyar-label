const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export const formatInr = (n: number | string): string =>
  inrFormatter.format(typeof n === 'string' ? Number(n) : n);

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
