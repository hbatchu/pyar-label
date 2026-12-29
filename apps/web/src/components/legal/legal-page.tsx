import type { ReactNode } from 'react';
import { POLICY_LAST_UPDATED } from '@/lib/legal';

/**
 * Shared shell for policy pages. Gives every legal page the same heading,
 * "last updated" line, and readable prose column.
 */
export function LegalPage({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <div className="container max-w-3xl py-16 md:py-24">
      <h1 className="font-display text-display-lg text-maroon-600">{title}</h1>
      <p className="mt-3 text-sm text-ink-500">Last updated: {POLICY_LAST_UPDATED}</p>
      {intro && <p className="mt-6 text-ink-700">{intro}</p>}
      <div className="legal-prose mt-8 space-y-6 text-ink-700">{children}</div>
    </div>
  );
}

/** A titled section within a policy page. */
export function LegalSection({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-serif text-xl text-ink-900">{heading}</h2>
      {children}
    </section>
  );
}
