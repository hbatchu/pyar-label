import { Star, TrendingUp, Award } from 'lucide-react';
import type { ProductStats } from '@/lib/catalog';

export function Stars({ rating, className = 'h-4 w-4' }: { rating: number; className?: string }) {
  const row = (style: string) => [1, 2, 3, 4, 5].map((n) => <Star key={n} className={`${className} flex-shrink-0 ${style}`} />);
  return (
    <span className="relative inline-flex" role="img" aria-label={`${rating.toFixed(1)} out of 5 stars`}>
      {row('text-ink-300')}
      <span className="absolute inset-y-0 left-0 flex overflow-hidden" style={{ width: `${(rating / 5) * 100}%` }}>
        {row('fill-gold-400 text-gold-500')}
      </span>
    </span>
  );
}

export function Badges({ stats }: { stats?: ProductStats }) {
  if (!stats) return null;
  return (
    <>
      {stats.bestSeller && (
        <span className="inline-flex items-center gap-1.5 bg-gold-200 px-2.5 py-1 text-sm font-medium text-maroon-700"><Award className="h-4 w-4" />Best seller</span>
      )}
      {stats.trending && (
        <span className="inline-flex items-center gap-1.5 bg-maroon-600 px-2.5 py-1 text-sm font-medium text-ivory-100"><TrendingUp className="h-4 w-4" />Trending</span>
      )}
    </>
  );
}
