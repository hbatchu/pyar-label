'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { usePathname } from 'next/navigation';

/**
 * Fades each route in as it mounts, keyed on the pathname, for a smooth
 * transition between pages. Disabled under prefers-reduced-motion.
 *
 * NOTE: deliberately enter-only (no AnimatePresence / exit). In the App
 * Router, keeping the previous route mounted to play an exit animation makes
 * framer-motion reference a lazily-loaded module that Next has already swapped
 * out during the RSC navigation, which throws
 * "Cannot read properties of undefined (reading 'call')" in the webpack
 * runtime. Re-mounting via the pathname key gives a smooth fade-in without it.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const reduce = useReducedMotion();

  if (reduce) return <>{children}</>;

  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 0.7, 0.2, 1] }}
    >
      {children}
    </motion.div>
  );
}
