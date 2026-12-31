'use client';

import { useEffect } from 'react';
import { X } from 'lucide-react';
import { LoginTabs } from '@/components/auth/login-tabs';

/**
 * A modal that asks the shopper to sign in or register before continuing to
 * checkout. Reuses the full LoginTabs (OTP + password + "create account"), so
 * once they sign in they are sent straight to `callbackUrl`.
 */
export function AuthGateModal({
  open,
  onClose,
  callbackUrl,
}: {
  open: boolean;
  onClose: () => void;
  callbackUrl: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Sign in to continue">
      <div className="absolute inset-0 bg-ink-900/60" onClick={onClose} />
      <div className="relative w-full max-w-md animate-cart-pop overflow-y-auto rounded-md bg-ivory-50 p-6 shadow-soft sm:p-8" style={{ maxHeight: '90vh' }}>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full text-ink-700 hover:bg-ivory-200"
        >
          <X className="h-5 w-5" />
        </button>
        <h2 className="text-center font-display text-2xl text-maroon-600">Sign in to continue</h2>
        <p className="mt-1 text-center text-sm text-ink-700">
          Please sign in or create an account to place your order.
        </p>
        <LoginTabs callbackUrl={callbackUrl} />
      </div>
    </div>
  );
}
