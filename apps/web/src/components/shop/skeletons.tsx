/** Shimmering placeholders shown while a page's data loads. */
export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i}>
          <div className="shimmer aspect-[3/4] w-full" />
          <div className="shimmer mt-4 h-5 w-3/4 rounded" />
          <div className="shimmer mt-2 h-4 w-1/2 rounded" />
          <div className="shimmer mt-2 h-5 w-1/3 rounded" />
        </div>
      ))}
    </div>
  );
}

export function CollectionSkeleton() {
  return (
    <div className="container py-10" role="status" aria-label="Loading collection">
      <div className="shimmer h-10 w-64 rounded" />
      <div className="shimmer mt-3 h-5 w-96 max-w-full rounded" />
      <div className="mt-8 flex gap-3">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="shimmer h-10 w-28 rounded-full" />)}
      </div>
      <div className="mt-8"><ProductGridSkeleton /></div>
    </div>
  );
}

export function ProductSkeleton() {
  return (
    <div className="container py-8" role="status" aria-label="Loading product">
      <div className="shimmer mb-6 h-4 w-48 rounded" />
      <div className="grid gap-10 lg:grid-cols-[1.1fr,1fr]">
        <div className="shimmer aspect-[3/4] w-full" />
        <div className="space-y-4">
          <div className="shimmer h-6 w-32 rounded-full" />
          <div className="shimmer h-12 w-4/5 rounded" />
          <div className="shimmer h-5 w-1/2 rounded" />
          <div className="shimmer h-9 w-40 rounded" />
          <div className="my-6 border-t border-ivory-300" />
          <div className="flex gap-2">
            {Array.from({ length: 4 }).map((_, i) => <div key={i} className="shimmer h-12 w-14 rounded" />)}
          </div>
          <div className="shimmer h-14 w-full rounded" />
          <div className="shimmer h-32 w-full rounded" />
        </div>
      </div>
    </div>
  );
}
