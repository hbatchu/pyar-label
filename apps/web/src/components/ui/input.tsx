import * as React from 'react';
import { cn } from '@/lib/utils';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'h-11 w-full border border-ivory-300 bg-white px-4 text-sm text-ink-900 placeholder:text-ink-500',
        'focus:border-maroon-600 focus:outline-none focus:ring-1 focus:ring-maroon-600/20',
        'disabled:cursor-not-allowed disabled:bg-ivory-200',
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = 'Input';

export const Label = React.forwardRef<HTMLLabelElement, React.LabelHTMLAttributes<HTMLLabelElement>>(
  ({ className, ...props }, ref) => (
    <label
      ref={ref}
      className={cn('mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-800', className)}
      {...props}
    />
  ),
);
Label.displayName = 'Label';
