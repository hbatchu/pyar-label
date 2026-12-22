import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { LotusMark } from '@/components/layout/logo';
import { buildMetadata } from '@/lib/seo';
import type { Metadata } from 'next';

export const metadata: Metadata = buildMetadata({ title: 'Not found', noIndex: true });

export default function NotFound() {
  return (
    <main className="paper-grain flex min-h-screen items-center justify-center">
      <div className="container text-center">
        <LotusMark className="mx-auto h-12 w-12 text-gold-400" />
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.4em] text-maroon-500">Error 404</p>
        <h1 className="mt-4 font-display text-display-xl text-maroon-600">We can't find that page</h1>
        <p className="mt-4 text-ink-700">It may have moved, or never existed. Let us take you home.</p>
        <Link href="/" className="mt-8 inline-block">
          <Button variant="primary">Back to shop</Button>
        </Link>
      </div>
    </main>
  );
}
