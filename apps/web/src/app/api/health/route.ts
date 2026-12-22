import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** Liveness + readiness check. Returns diagnostics on failure (no secrets). */
export async function GET() {
  const hasDbUrl = !!process.env.DATABASE_URL;
  const dbHost = (process.env.DATABASE_URL ?? '')
    .replace(/\/\/[^@]*@/, '//***@') // mask credentials
    .slice(0, 90);
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ ok: true, hasDbUrl, dbHost, ts: new Date().toISOString() });
  } catch (e: unknown) {
    const err = e as { message?: string; name?: string };
    return NextResponse.json(
      {
        ok: false,
        hasDbUrl,
        dbHost,
        errorName: err?.name ?? null,
        error: String(err?.message ?? e).slice(0, 600),
      },
      { status: 200 }, // 200 so the body is easy to read
    );
  }
}
