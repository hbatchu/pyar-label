import Link from 'next/link';
import { SignOutButton } from '@/components/layout/sign-out-button';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { Logo } from '@/components/layout/logo';
import { ADMIN_NAV } from '@/components/admin/admin-nav-items';
import { AdminMobileNav } from '@/components/admin/admin-nav';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session?.user || !['ADMIN', 'SUPERADMIN', 'STAFF'].includes(session.user.role)) redirect('/admin-login');

  const userLabel = session.user.name ?? session.user.email ?? 'Admin';

  return (
    <div className="min-h-screen bg-ivory-100 md:flex">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 flex-shrink-0 border-r border-ivory-300 bg-ivory-50 md:flex md:flex-col">
        <div className="border-b border-ivory-300 p-6">
          <Logo variant="full" />
        </div>
        <nav className="flex-1 space-y-1 p-4">
          {ADMIN_NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 rounded px-3 py-2 text-sm text-ink-800 transition-colors hover:bg-ivory-200 hover:text-maroon-600"
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-ivory-300 p-4">
          <div className="mb-3 text-xs text-ink-500">
            <div className="font-semibold text-ink-900">{userLabel}</div>
            <div className="text-[10px] uppercase tracking-wider">{session.user.role}</div>
          </div>
          <SignOutButton className="w-full rounded px-3 py-2 text-sm text-ink-800 hover:bg-ivory-200" />
        </div>
      </aside>

      {/* Mobile top bar + drawer */}
      <AdminMobileNav userLabel={userLabel} role={session.user.role} />

      <main className="flex-1 overflow-x-hidden p-4 sm:p-6 md:p-10">{children}</main>
    </div>
  );
}
