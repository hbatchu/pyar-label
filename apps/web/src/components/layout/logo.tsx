import Image from 'next/image';
import Link from 'next/link';
import { cn } from '@/lib/utils';

const ART = {
  lockup: { src: '/images/logo-lockup.png', width: 876, height: 620 },
  wordmark: { src: '/images/logo-wordmark.png', width: 876, height: 240 },
};

const SIZES = {
  full: 'w-32 md:w-44',
  wordmark: 'w-32 md:w-44',
  hero: 'w-72 md:w-80',
};

export function Logo({ className, variant = 'full' }: { className?: string; variant?: keyof typeof SIZES }) {
  const art = variant === 'wordmark' ? ART.wordmark : ART.lockup;
  const mask = `url(${art.src})`;
  return (
    <Link
      href="/"
      aria-label="PYAR The Ethnic Label, home"
      className={cn('logo-reveal relative inline-block', SIZES[variant], className)}
    >
      <Image {...art} alt="" priority sizes={variant === 'hero' ? '320px' : '176px'} className="h-auto w-full" />
      <span aria-hidden className="logo-sheen" style={{ WebkitMaskImage: mask, maskImage: mask }} />
    </Link>
  );
}

export function LotusMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 32" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
      <path d="M24 3c6 7 7 17 0 26-7-9-6-19 0-26Z" />
      <path d="M12 7c6 2 10 7 12 22C14 25 10 17 12 7ZM36 7c-6 2-10 7-12 22 10-4 14-12 12-22Z" />
      <path d="M2 14c8 0 14 4 22 15C12 30 5 24 2 14ZM46 14c-8 0-14 4-22 15 12 1 19-5 22-15Z" />
    </svg>
  );
}
