'use client';

import { signOut } from 'next-auth/react';
import { LogOut } from 'lucide-react';
import { cn } from '@/lib/utils';

export function SignOutButton({ className }: { className?: string }) {
  return (
    <button type="button" onClick={() => signOut({ callbackUrl: '/' })} className={cn('flex items-center gap-2', className)}>
      <LogOut className="h-4 w-4" /> Sign out
    </button>
  );
}
