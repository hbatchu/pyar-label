'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useCallback, useEffect, useState } from 'react';
import { Search, ShoppingBag, Heart, User, Menu, X } from 'lucide-react';
import { Logo } from './logo';
import { NAV } from '@/lib/brand';
import { cn } from '@/lib/utils';

const ICON = 'h-7 w-7 md:h-8 md:w-8';
const ICON_BUTTON =
  'relative flex h-12 min-w-12 items-center justify-center gap-2 rounded-full px-2 text-ink-900 transition-colors hover:bg-ivory-200 hover:text-maroon-600';

export function Header() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const userId = session?.user?.id;
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const [bump, setBump] = useState(false);
  const [cartCount, setCartCount] = useState(0);

  // The bag count is fetched in the browser (not rendered on the server) so the
  // shop pages stay cacheable at the CDN without reading cookies.
  const refreshCount = useCallback(async () => {
    try {
      const res = await fetch('/api/cart/count', { cache: 'no-store' });
      if (res.ok) setCartCount(((await res.json()) as { count: number }).count);
    } catch {
      /* offline — keep the last known count */
    }
  }, []);

  useEffect(() => {
    void refreshCount();
  }, [refreshCount, pathname, userId]);

  useEffect(() => {
    // When a product is added to the bag anywhere, pulse the bag icon.
    let timer: ReturnType<typeof setTimeout>;
    const onAdded = () => {
      setBump(true);
      clearTimeout(timer);
      timer = setTimeout(() => setBump(false), 600);
      void refreshCount();
    };
    const onChanged = () => void refreshCount();
    window.addEventListener('cart:added', onAdded);
    window.addEventListener('cart:changed', onChanged);
    return () => {
      window.removeEventListener('cart:added', onAdded);
      window.removeEventListener('cart:changed', onChanged);
      clearTimeout(timer);
    };
  }, [refreshCount]);

  useEffect(() => {
    // Separate thresholds stop the header flickering when its own height change moves the page.
    const onScroll = () => setCompact((c) => (c ? window.scrollY > 10 : window.scrollY > 160));
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    // Lock the page behind the drawer so touch scrolling stays in the menu.
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const firstName = session?.user?.name?.split(' ')[0];
  const accountHref = session ? '/account' : '/login';

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-gold-400/40 bg-ivory-50 shadow-soft">
        <div className={cn('container grid grid-cols-[1fr_auto_1fr] items-center', compact ? 'py-2' : 'py-3')}>
          <div className="flex items-center">
            <button onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} className={cn(ICON_BUTTON, '-ml-2 lg:hidden')}>
              <Menu className={ICON} strokeWidth={1.6} />
            </button>
            <button
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search"
              aria-expanded={searchOpen}
              className={cn(ICON_BUTTON, 'hidden sm:flex lg:-ml-2')}
            >
              <Search className={ICON} strokeWidth={1.6} />
              <span className="hidden text-base lg:inline">Search</span>
            </button>
          </div>

          <Logo key={compact ? 'compact' : 'full'} variant={compact ? 'wordmark' : 'full'} />

          <div className="-mr-2 flex items-center justify-end md:gap-2">
            <Link href={accountHref} aria-label={session ? 'Your account' : 'Sign in'} className={ICON_BUTTON}>
              <User className={ICON} strokeWidth={1.6} />
              <span className="hidden max-w-28 truncate text-base xl:inline">{session ? `Hi, ${firstName ?? 'there'}` : 'Sign in'}</span>
            </Link>
            <Link href="/account/wishlist" aria-label="Wishlist" className={cn(ICON_BUTTON, 'hidden sm:flex')}>
              <Heart className={ICON} strokeWidth={1.6} />
            </Link>
            <Link href="/cart" aria-label={`Bag, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`} className={ICON_BUTTON}>
              <ShoppingBag className={cn(ICON, bump && 'animate-cart-bump text-maroon-600')} strokeWidth={1.6} />
              {cartCount > 0 && (
                <span className="absolute right-0 top-0 flex h-6 min-w-6 items-center justify-center rounded-full bg-maroon-600 px-1 text-sm font-semibold text-ivory-100">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        <nav aria-label="Categories" className="hidden border-t border-ivory-300 lg:block">
          <ul className="container flex justify-center gap-9">
            {NAV.map((n) => {
              const active = pathname === n.href;
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'block border-b-2 py-3 text-base transition-colors hover:text-maroon-600',
                      active ? 'border-maroon-600 font-medium text-maroon-600' : 'border-transparent text-ink-900',
                    )}
                  >
                    {n.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {searchOpen && (
          <form action="/search" role="search" className="border-t border-ivory-300">
            <div className="container flex items-center gap-3 py-3">
              <input
                name="q"
                autoFocus
                aria-label="Search products"
                placeholder="Search by name, colour or code (e.g. AR001)"
                className="w-full bg-transparent py-2 text-xl placeholder:text-ink-500 focus:outline-none"
              />
              <button className="bg-maroon-600 px-6 py-3 text-base text-ivory-100 hover:bg-maroon-700">Search</button>
            </div>
          </form>
        )}
      </header>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-ink-900/50" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-0 h-full w-80 max-w-[85%] overflow-y-auto overscroll-contain bg-ivory-50 p-6">
            <div className="mb-6 flex items-center justify-between">
              <Logo variant="wordmark" />
              <button autoFocus onClick={() => setOpen(false)} aria-label="Close menu" className={ICON_BUTTON}>
                <X className="h-7 w-7" />
              </button>
            </div>
            <form action="/search" role="search" className="mb-4">
              <input name="q" aria-label="Search products" placeholder="Search" className="w-full border border-ivory-400 bg-white px-4 py-3 text-base" />
            </form>
            <nav aria-label="Categories">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="block border-b border-ivory-300 py-3 font-display text-xl text-ink-900">
                  {n.label}
                </Link>
              ))}
            </nav>
            <div className="mt-6 text-base">
              <Link href={accountHref} className="block py-2">{session ? 'My account' : 'Sign in'}</Link>
              <Link href="/account/orders" className="block py-2">My orders</Link>
              <Link href="/account/wishlist" className="block py-2">Wishlist</Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
