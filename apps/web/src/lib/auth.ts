import type { NextAuthOptions, DefaultSession } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import CredentialsProvider from 'next-auth/providers/credentials';
import EmailProvider from 'next-auth/providers/email';
import { PrismaAdapter } from '@next-auth/prisma-adapter';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from './db';
import { sendEmail } from './email';
import { renderMagicLinkEmail } from './emails/magic-link';
import type { PrismaClient, UserRole } from '@prisma/client';

declare module 'next-auth' {
  interface Session extends DefaultSession {
    user: { id: string; role: UserRole } & DefaultSession['user'];
  }
  interface User {
    role: UserRole;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string;
    role: UserRole;
  }
}

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const authOptions: NextAuthOptions = {
  // prisma is an extended client (connection-retry); the adapter only uses model
  // operations, which the extension preserves at runtime.
  adapter: PrismaAdapter(prisma as unknown as PrismaClient),
  session: { strategy: 'jwt', maxAge: 30 * 24 * 60 * 60 },
  pages: {
    signIn: '/login',
    verifyRequest: '/verify',
    error: '/login',
  },
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
      allowDangerousEmailAccountLinking: true,
      profile(profile) {
        return {
          id: profile.sub,
          name: profile.name,
          email: profile.email,
          image: profile.picture,
          role: 'CUSTOMER',
        };
      },
    }),

    EmailProvider({
      from: process.env.SES_FROM_EMAIL,
      maxAge: 15 * 60,
      async sendVerificationRequest({ identifier, url }) {
        await sendEmail({
          to: identifier,
          subject: 'Sign in to PYAR The Ethnic Label',
          html: await renderMagicLinkEmail({ url }),
        });
      },
    }),

    CredentialsProvider({
      name: 'Email & Password',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;
        const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
        if (!user?.passwordHash) return null;
        const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!ok) return null;
        await prisma.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() },
        });
        return {
          id: user.id,
          email: user.email ?? undefined,
          name: user.name ?? undefined,
          image: user.image ?? undefined,
          role: user.role,
        };
      },
    }),

    CredentialsProvider({
      id: 'otp',
      name: 'Phone OTP',
      credentials: {
        identifier: { label: 'Phone / Email', type: 'text' },
        code: { label: 'OTP', type: 'text' },
      },
      async authorize(raw) {
        const { identifier, code } = (raw ?? {}) as { identifier?: string; code?: string };
        if (!identifier || !code) return null;
        const otp = await prisma.otp.findFirst({
          where: {
            identifier,
            purpose: { in: ['LOGIN', 'REGISTER'] },
            consumedAt: null,
            expiresAt: { gt: new Date() },
          },
          orderBy: { createdAt: 'desc' },
        });
        if (!otp || otp.attempts >= 5) return null;
        const ok = await bcrypt.compare(code, otp.codeHash);
        await prisma.otp.update({
          where: { id: otp.id },
          data: ok ? { consumedAt: new Date() } : { attempts: { increment: 1 } },
        });
        if (!ok) return null;

        const isEmail = identifier.includes('@');
        // OTP sign-in is for registered customers only — never create an account here.
        const existing = await prisma.user.findUnique({
          where: isEmail ? { email: identifier } : { phone: identifier },
          select: { id: true },
        });
        if (!existing) return null;
        const user = await prisma.user.update({
          where: { id: existing.id },
          data: isEmail ? { emailVerified: new Date() } : { phoneVerified: new Date() },
        });
        return {
          id: user.id,
          email: user.email ?? undefined,
          name: user.name ?? undefined,
          image: user.image ?? undefined,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role: UserRole }).role ?? 'CUSTOMER';
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.role = token.role;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
