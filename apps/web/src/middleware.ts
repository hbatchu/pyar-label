import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Protect /admin and /account. Unauthenticated admins go to the admin-only
  // sign-in (/admin-login); customers go to /login.
  const isAdminArea = pathname.startsWith('/admin');
  if (isAdminArea || pathname.startsWith('/account')) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token) {
      const url = req.nextUrl.clone();
      url.pathname = isAdminArea ? '/admin-login' : '/login';
      url.searchParams.set('callbackUrl', pathname);
      return NextResponse.redirect(url);
    }
    if (pathname.startsWith('/admin') && !['ADMIN', 'SUPERADMIN', 'STAFF'].includes(String(token.role))) {
      const url = req.nextUrl.clone();
      url.pathname = '/';
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/account/:path*'],
};
