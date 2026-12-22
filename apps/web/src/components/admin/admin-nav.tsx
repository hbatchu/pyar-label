'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  Boxes,
  Star,
  Ticket,
  Megaphone,
  Newspaper,
  Menu,
  X,
} from 'lucide-react';
import { Logo } from '@/components/layout/logo';
import { SignOutButton } from '@/components/layout/sign-out-button';
import { cn } from '@/lib/utils';

export const ADMIN_NAV = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { href: '/admin/products', label: 'Products', icon: Package },
  { href: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { href: '/admin/coupons', label: 'Coupons', icon: Ticket },
  { href: '/admin/banners', label: 'Sale Banner', icon: Megaphone },
  { href: '/admin/blog', label: 'Journal', icon: Newspaper },
  { href: '/admin/reviews', label: 'Reviews', icon: Star },
  { href: '/admin/customers', label: 'Customers', icon: Users },
];

/** Mobile-only top bar + slide-in drawer, so every admin option is reachable on a phone. */
export function AdminMobileNav({ userLabel, role }: { userLabel: string; role: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Close the drawer whenever the route changes.
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="md:hidden">
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-ivory-300 bg-ivory-50 px-4 py-3">
        <Logo variant="wordmark" />
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open admin menu"
          aria-expanded={open}
          className="flex h-11 w-11 items-center justify-center rounded text-ink-900 hover:bg-ivory-200"
        >
          <Menu className="h-6 w-6" />
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Admin menu">
          <div className="absolute inset-0 bg-ink-900/50" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-0 flex h-full w-72 max-w-[85%] flex-col overflow-y-auto overscroll-contain bg-ivory-50">
            <div className="flex items-center justify-between border-b border-ivory-300 p-4">
              <Logo variant="wordmark" />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="flex h-11 w-11 items-center justify-center rounded text-ink-900 hover:bg-ivory-200"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {ADMIN_NAV.map(({ href, label, icon: Icon }) => {
                const active = href === '/admin' ? pathname === href : pathname.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    className={cn(
                      'flex items-center gap-3 rounded px-3 py-3 text-base transition-colors',
                      active ? 'bg-ivory-200 font-medium text-maroon-600' : 'text-ink-800 hover:bg-ivory-200',
                    )}
                  >
                    <Icon className="h-5 w-5" />
                    {label}
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-ivory-300 p-4">
              <div className="mb-3 text-xs text-ink-500">
                <div className="font-semibold text-ink-900">{userLabel}</div>
                <div className="text-[10px] uppercase tracking-wider">{role}</div>
              </div>
              <SignOutButton className="w-full rounded px-3 py-2 text-sm text-ink-800 hover:bg-ivory-200" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
