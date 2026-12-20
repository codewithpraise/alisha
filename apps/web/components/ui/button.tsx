'use client';

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass disabled:pointer-events-none disabled:opacity-45 active:scale-[0.98]',
  {
    variants: {
      variant: {
        primary: 'bg-brass text-brass-contrast hover:bg-brass-strong shadow-sm',
        subtle:
          'bg-raised/80 text-ivory border border-hairline/80 hover:border-brass/50 hover:bg-raised',
        ghost: 'text-muted hover:text-ivory hover:bg-raised/60',
        sacred: 'bg-sacred text-sacred-contrast hover:opacity-95',
        warn: 'bg-warn text-warn-contrast hover:opacity-95',
        danger: 'bg-danger text-danger-contrast hover:opacity-95',
        outline:
          'border border-hairline text-ivory hover:border-brass/60 hover:text-brass bg-transparent',
      },
      size: {
        xs: 'h-7 px-3 text-xs',
        sm: 'h-8 px-3.5 text-xs',
        md: 'h-10 px-4 text-sm',
        lg: 'h-11 px-5 text-sm',
        icon: 'h-9 w-9 p-0',
      },
    },
    defaultVariants: {
      variant: 'subtle',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
);
Button.displayName = 'Button';
