'use client';

import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import type { FacetBucket } from '@/lib/product-query';

interface Props {
  facets: { colors: FacetBucket[]; fabrics: FacetBucket[]; sizes: FacetBucket[] };
  priceBounds: { min: number; max: number };
  selected: {
    colors: string[];
    fabrics: string[];
    sizes: string[];
    minPrice?: number;
    maxPrice?: number;
  };
}

export function ProductFilters({ facets, priceBounds, selected }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);

  const activeCount =
    selected.colors.length +
    selected.fabrics.length +
    selected.sizes.length +
    (selected.minPrice != null ? 1 : 0) +
    (selected.maxPrice != null ? 1 : 0);

  function commit(next: URLSearchParams) {
    next.delete('page'); // any filter change resets pagination
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function toggle(key: 'colors' | 'fabrics' | 'sizes', value: string) {
    const next = new URLSearchParams(params.toString());
    const current = next.getAll(key);
    next.delete(key);
    const after = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
    after.forEach((v) => next.append(key, v));
    commit(next);
  }

  function setPrice(min: string, max: string) {
    const next = new URLSearchParams(params.toString());
    min ? next.set('minPrice', min) : next.delete('minPrice');
    max ? next.set('maxPrice', max) : next.delete('maxPrice');
    commit(next);
  }

  function clearAll() {
    const next = new URLSearchParams(params.toString());
    ['colors', 'fabrics', 'sizes', 'minPrice', 'maxPrice'].forEach((k) => next.delete(k));
    commit(next);
  }

  const body = (
    <div className="space-y-7">
      {facets.colors.length > 0 && (
        <FacetGroup title="Colour">
          {facets.colors.map((b) => (
            <Check key={b.value} label={b.value} count={b.count} checked={selected.colors.includes(b.value)} onChange={() => toggle('colors', b.value)} />
          ))}
        </FacetGroup>
      )}
      {facets.sizes.length > 0 && (
        <FacetGroup title="Size">
          {facets.sizes.map((b) => (
            <Check key={b.value} label={b.value} count={b.count} checked={selected.sizes.includes(b.value)} onChange={() => toggle('sizes', b.value)} />
          ))}
        </FacetGroup>
      )}
      {facets.fabrics.length > 0 && (
        <FacetGroup title="Fabric">
          {facets.fabrics.map((b) => (
            <Check key={b.value} label={b.value} count={b.count} checked={selected.fabrics.includes(b.value)} onChange={() => toggle('fabrics', b.value)} />
          ))}
        </FacetGroup>
      )}
      <FacetGroup title={`Price (₹${priceBounds.min.toLocaleString('en-IN')}–₹${priceBounds.max.toLocaleString('en-IN')})`}>
        <PriceRange
          min={priceBounds.min}
          max={priceBounds.max}
          valueMin={selected.minPrice}
          valueMax={selected.maxPrice}
          onApply={setPrice}
        />
      </FacetGroup>

      {activeCount > 0 && (
        <button onClick={clearAll} className="text-sm text-maroon-600 hover:underline">
          Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <>
      {/* Mobile trigger */}
      <button
        onClick={() => setOpen(true)}
        className="mb-4 flex items-center gap-2 border border-ivory-400 px-4 py-2 text-sm lg:hidden"
      >
        <SlidersHorizontal className="h-4 w-4" />
        Filters{activeCount > 0 ? ` (${activeCount})` : ''}
      </button>

      {/* Desktop sidebar */}
      <aside className="hidden lg:block">{body}</aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <div className="absolute inset-0 bg-ink-900/50" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-0 h-full w-80 max-w-[88%] overflow-y-auto bg-ivory-50 p-6">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="font-display text-2xl text-maroon-600">Filters</h2>
              <button onClick={() => setOpen(false)} aria-label="Close filters"><X className="h-6 w-6" /></button>
            </div>
            {body}
          </div>
        </div>
      )}
    </>
  );
}

function FacetGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-3 font-serif text-sm font-semibold uppercase tracking-wider text-ink-900">{title}</h3>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function Check({ label, count, checked, onChange }: { label: string; count: number; checked: boolean; onChange: () => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-800">
      <input type="checkbox" checked={checked} onChange={onChange} className="h-4 w-4 accent-maroon-600" />
      <span className="flex-1">{label}</span>
      <span className="text-xs text-ink-500">{count}</span>
    </label>
  );
}

function PriceRange({
  min,
  max,
  valueMin,
  valueMax,
  onApply,
}: {
  min: number;
  max: number;
  valueMin?: number;
  valueMax?: number;
  onApply: (min: string, max: string) => void;
}) {
  const [lo, setLo] = useState(valueMin != null ? String(valueMin) : '');
  const [hi, setHi] = useState(valueMax != null ? String(valueMax) : '');
  return (
    <div className="flex items-center gap-2">
      <input type="number" inputMode="numeric" min={min} max={max} value={lo} onChange={(e) => setLo(e.target.value)} placeholder={`${min}`} className="w-20 border border-ivory-400 bg-white px-2 py-1 text-sm" aria-label="Minimum price" />
      <span className="text-ink-500">–</span>
      <input type="number" inputMode="numeric" min={min} max={max} value={hi} onChange={(e) => setHi(e.target.value)} placeholder={`${max}`} className="w-20 border border-ivory-400 bg-white px-2 py-1 text-sm" aria-label="Maximum price" />
      <button onClick={() => onApply(lo, hi)} className="bg-maroon-600 px-3 py-1 text-xs uppercase tracking-wide text-ivory-100 hover:bg-maroon-700">
        Go
      </button>
    </div>
  );
}
