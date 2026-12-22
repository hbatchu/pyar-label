/**
 * Branded loading state. Shown as the route's Suspense fallback — notably on a
 * cold start, while Aurora Serverless resumes from its idle (scale-to-zero)
 * state, so the first visit shows an intentional spinner instead of a blank page.
 */
export function LoadingScreen({ message = 'Just a moment…' }: { message?: string }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 px-4 text-center">
      <span className="relative inline-flex h-14 w-14" role="status" aria-label="Loading">
        <span className="absolute inset-0 rounded-full border-[3px] border-ivory-300" />
        <span className="absolute inset-0 animate-spin rounded-full border-[3px] border-transparent border-t-maroon-600 border-r-gold-400" />
      </span>
      <div>
        <p className="font-display text-3xl text-maroon-600">Pyar</p>
        <p className="mt-1 text-sm text-ink-500">{message}</p>
      </div>
    </div>
  );
}
