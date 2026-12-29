import { Prisma, PrismaClient } from '@prisma/client';

/**
 * Aurora Serverless v2 runs at min 0 ACU (auto-pause) to stay at ~$0 when idle.
 * The first query after an idle period has to wait ~15-30s for the cluster to
 * resume, and early connection attempts fail until it is up. We retry those
 * transient connection errors so a cold start never surfaces as a 500 — the
 * request just waits (the UI shows a spinner meanwhile). Once warm, queries hit
 * the happy path on the first try with no added latency.
 */
const CONNECTION_ERROR_CODES = new Set(['P1000', 'P1001', 'P1002', 'P1008', 'P1017']);

function isConnectionError(e: unknown): boolean {
  if (e instanceof Prisma.PrismaClientInitializationError) return true;
  if (e instanceof Prisma.PrismaClientKnownRequestError) return CONNECTION_ERROR_CODES.has(e.code);
  const msg = e instanceof Error ? e.message : '';
  return /can't reach database|reach database server|connection.*(refused|closed|reset)|ECONNREFUSED|ETIMEDOUT|timed out|terminating connection/i.test(
    msg,
  );
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function createPrismaClient() {
  const base = new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

  return base.$extends({
    query: {
      async $allOperations({ args, query }) {
        const MAX_ATTEMPTS = 8; // ~33s of backoff total, covering an Aurora resume
        let lastError: unknown;
        for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
          try {
            return await query(args);
          } catch (error) {
            lastError = error;
            if (!isConnectionError(error) || attempt === MAX_ATTEMPTS) throw error;
            await sleep(Math.min(6000, 1500 * attempt));
          }
        }
        throw lastError;
      },
    },
  });
}

type ExtendedPrismaClient = ReturnType<typeof createPrismaClient>;

/** The client handed to an interactive `$transaction(async (tx) => …)` callback. */
export type PrismaTransactionClient = Parameters<Parameters<ExtendedPrismaClient['$transaction']>[0]>[0];

const globalForPrisma = globalThis as unknown as { prisma?: ExtendedPrismaClient };

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
