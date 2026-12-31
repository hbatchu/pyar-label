'use client';

import { motion, useReducedMotion } from 'framer-motion';

/**
 * Reveal text letter-by-letter (or word-by-word) on mount.
 * (After React Bits' "SplitText".) Screen readers get the plain text.
 */
export function SplitText({
  text,
  className,
  by = 'letter',
  delay = 0,
  stagger = 0.05,
}: {
  text: string;
  className?: string;
  by?: 'letter' | 'word';
  delay?: number;
  stagger?: number;
}) {
  const reduce = useReducedMotion();
  if (reduce) return <span className={className}>{text}</span>;

  const parts = by === 'letter' ? Array.from(text) : text.split(/(\s+)/);
  return (
    <span className={className} aria-label={text}>
      {parts.map((p, i) =>
        /^\s+$/.test(p) ? (
          <span key={i} aria-hidden> </span>
        ) : (
          <motion.span
            key={i}
            aria-hidden
            className="inline-block will-change-transform"
            initial={{ opacity: 0, y: '0.45em', rotateX: -40 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 0.7, 0.2, 1], delay: delay + i * stagger }}
          >
            {p}
          </motion.span>
        ),
      )}
    </span>
  );
}
