import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import type { Metadata } from 'next';
import { authOptions } from '@/lib/auth';
import { buildMetadata } from '@/lib/seo';
import { AdminLoginForm } from '@/components/auth/admin-login-form';

export const metadata: Metadata = buildMetadata({
  title: 'Admin sign in',
  path: '/admin-login',
  noIndex: true,
});

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: { callbackUrl?: string };
}) {
  // Already signed in as staff/admin → go straight to the dashboard.
  const session = await getServerSession(authOptions);
  if (session?.user && ['ADMIN', 'SUPERADMIN', 'STAFF'].includes(session.user.role)) {
    redirect('/admin');
  }

  const callbackUrl = searchParams.callbackUrl?.startsWith('/admin') ? searchParams.callbackUrl : '/admin';

  return (
    <>
      <h1 className="text-center font-display text-3xl text-maroon-600">Admin sign in</h1>
      <p className="mt-1 text-center text-sm text-ink-700">
        Staff access only — sign in with your email and password.
      </p>
      <AdminLoginForm callbackUrl={callbackUrl} />
    </>
  );
}
