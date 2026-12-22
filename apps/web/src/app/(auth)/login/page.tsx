import { buildMetadata } from '@/lib/seo';
import { LoginTabs } from '@/components/auth/login-tabs';
import type { Metadata } from 'next';

export const metadata: Metadata = buildMetadata({
  title: 'Sign in',
  path: '/login',
  noIndex: true,
});

export default function LoginPage({ searchParams }: { searchParams: { callbackUrl?: string; error?: string } }) {
  return (
    <>
      <h1 className="text-center font-display text-3xl text-maroon-600">Welcome back</h1>
      <p className="mt-1 text-center text-sm text-ink-700">Sign in to your PYAR account</p>
      {searchParams.error && (
        <p className="mt-4 rounded bg-red-50 p-3 text-center text-sm text-red-700">
          Could not sign you in. Try again.
        </p>
      )}
      <LoginTabs callbackUrl={searchParams.callbackUrl ?? '/account'} />
    </>
  );
}
