'use client';

import { useMemo, useState } from 'react';
import { Plus, X } from 'lucide-react';

interface Row {
  size: string;
  quantity: number;
}

const DEFAULT_ROWS: Row[] = [
  { size: 'M', quantity: 6 },
  { size: 'L', quantity: 6 },
  { size: 'XL', quantity: 6 },
  { size: 'XXL', quantity: 6 },
];

/**
 * Per-size stock editor for the Add-product form. Emits a JSON array of
 * { size, quantity } into a hidden field (default name "sizeStock") that
 * createProduct reads to build one variant per size with its own inventory.
 */
export function SizeStockEditor({ name = 'sizeStock' }: { name?: string }) {
  const [rows, setRows] = useState<Row[]>(DEFAULT_ROWS);

  const clean = useMemo(
    () =>
      rows
        .map((r) => ({ size: r.size.trim(), quantity: Math.max(0, Math.trunc(Number(r.quantity) || 0)) }))
        .filter((r) => r.size.length > 0),
    [rows],
  );

  function update(i: number, patch: Partial<Row>) {
    setRows((rs) => rs.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }
  function add() {
    setRows((rs) => [...rs, { size: '', quantity: 0 }]);
  }
  function remove(i: number) {
    setRows((rs) => (rs.length > 1 ? rs.filter((_, idx) => idx !== i) : rs));
  }

  return (
    <div>
      <input type="hidden" name={name} value={JSON.stringify(clean)} />
      <div className="space-y-2">
        <div className="grid grid-cols-[1fr,7rem,2rem] gap-2 text-[11px] font-medium uppercase tracking-wider text-ink-500">
          <span>Size</span>
          <span>Quantity</span>
          <span />
        </div>
        {rows.map((r, i) => (
          <div key={i} className="grid grid-cols-[1fr,7rem,2rem] items-center gap-2">
            <input
              value={r.size}
              onChange={(e) => update(i, { size: e.target.value })}
              placeholder="e.g. M"
              className="h-9 border border-ivory-400 bg-white px-2 text-sm focus:border-maroon-600 focus:outline-none"
            />
            <input
              type="number"
              min={0}
              max={100000}
              value={r.quantity}
              onChange={(e) => update(i, { quantity: Number(e.target.value) })}
              className="h-9 border border-ivory-400 bg-white px-2 text-right text-sm focus:border-maroon-600 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => remove(i)}
              aria-label={`Remove size ${r.size || i + 1}`}
              className="flex h-9 w-8 items-center justify-center text-ink-400 hover:text-red-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={add}
        className="mt-3 inline-flex items-center gap-1.5 border border-ivory-400 px-3 py-1.5 text-sm text-ink-800 hover:bg-ivory-200"
      >
        <Plus className="h-3.5 w-3.5" /> Add size
      </button>
      <p className="mt-2 text-xs text-ink-500">One line per size. Quantity is the on-hand stock for that size.</p>
    </div>
  );
}
