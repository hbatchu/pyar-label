'use client';

import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';

/** Submit button that disables itself and shows a busy label while its form's server action runs. */
export function PendingButton({
  children,
  pendingLabel,
  className,
}: {
  children: React.ReactNode;
  pendingLabel: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="primary" size="sm" disabled={pending} aria-busy={pending} className={className}>
      {pending ? pendingLabel : children}
    </Button>
  );
}
