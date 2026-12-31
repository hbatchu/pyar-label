'use client';

import { useRef } from 'react';
import { cn } from '@/lib/utils';

/**
 * Card with a soft gold spotlight that follows the cursor and a gentle lift on
 * hover. (After React Bits' "SpotlightCard".) Pure CSS variables — no re-renders.
 */
export function SpotlightCard({
  children,
  className,
  color = 'rgba(212, 175, 55, 0.18)',
}: {
  children: React.ReactNode;
  className?: string;
  color?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--sx', `${e.clientX - r.left}px`);
    el.style.setProperty('--sy', `${e.clientY - r.top}px`);
  }

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      className={cn(
        'group/spot relative isolate overflow-hidden transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-elevated motion-reduce:hover:translate-y-0',
        className,
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-300 group-hover/spot:opacity-100"
        style={{ background: `radial-gradient(420px circle at var(--sx, 50%) var(--sy, 50%), ${color}, transparent 65%)` }}
      />
      {children}
    </div>
  );
}
