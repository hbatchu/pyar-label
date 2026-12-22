'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';

export function SortSelect({ value, withRelevance = false }: { value: string; withRelevance?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  function onChange(sort: string) {
    const next = new URLSearchParams(params.toString());
    if (sort === (withRelevance ? 'relevance' : 'new')) next.delete('sort');
    else next.set('sort', sort);
    next.delete('page');
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return (
    <label className="flex items-center gap-3 text-base">
      Sort by
      <select value={value} onChange={(e) => onChange(e.target.value)} className="border border-ivory-400 bg-white px-3 py-2">
        {withRelevance && <option value="relevance">Relevance</option>}
        <option value="new">Newest</option>
        <option value="price-asc">Price, low to high</option>
        <option value="price-desc">Price, high to low</option>
      </select>
    </label>
  );
}
