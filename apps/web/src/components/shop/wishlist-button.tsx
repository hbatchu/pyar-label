'use client';

import { Heart } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { cn } from '@/lib/utils';

const KEY = ['wishlist'];

export function WishlistButton({ productId, title, className }: { productId: string; title: string; className?: string }) {
  const { status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const qc = useQueryClient();
  const { data: ids = [] } = useQuery<string[]>({
    queryKey: KEY,
    enabled: status === 'authenticated',
    queryFn: async () => {
      const res = await fetch('/api/wishlist');
      if (!res.ok) throw new Error('Wishlist unavailable');
      return res.json();
    },
  });
  const saved = ids.includes(productId);

  async function toggle() {
    if (status !== 'authenticated') {
      router.push(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
      return;
    }
    const res = await fetch('/api/wishlist', {
      method: saved ? 'DELETE' : 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ productId }),
    });
    if (!res.ok) return;
    qc.setQueryData<string[]>(KEY, (old = []) => (saved ? old.filter((id) => id !== productId) : [...old, productId]));
    if (pathname === '/account/wishlist') router.refresh();
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${title} from wishlist` : `Save ${title} to wishlist`}
      className={cn('flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-ivory-50 text-maroon-600 shadow-soft hover:bg-white', className)}
    >
      <Heart className={cn('h-6 w-6', saved && 'fill-maroon-600')} strokeWidth={1.6} />
    </button>
  );
}
