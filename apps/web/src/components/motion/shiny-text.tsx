import { cn } from '@/lib/utils';

/**
 * Text with a slow light sweep across it. (After React Bits' "ShinyText".)
 * CSS-only, so it works in server components; disabled under reduced motion
 * by the global rule in globals.css.
 */
export function ShinyText({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn('shiny-text', className)}>{children}</span>;
}
