'use client';

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'btn-editorial relative inline-flex items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-full text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass disabled:pointer-events-none disabled:opacity-55 active:scale-[0.96]',
  {
    variants: {
      variant: {
        primary: 'btn-editorial-primary bg-brass text-brass-contrast font-semibold shadow-[0_6px_22px_-8px_rgb(var(--accent-rgb)/0.65)]',
        subtle:
          'btn-editorial-subtle bg-raised/85 text-ivory border border-hairline/85 hover:border-brass/60',
        ghost: 'btn-editorial-ghost text-muted hover:text-ivory hover:bg-raised/65',
        sacred: 'btn-editorial-sacred bg-sacred text-sacred-contrast font-semibold shadow-[0_6px_20px_-8px_rgb(var(--sacred-rgb)/0.6)]',
        warn: 'bg-warn text-warn-contrast font-semibold hover:brightness-105',
        danger: 'bg-danger text-danger-contrast font-semibold hover:brightness-105',
        outline:
          'btn-editorial-outline border border-hairline text-ivory bg-transparent hover:border-brass/70',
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
  ({ className, variant, size, type = 'button', children, ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    >
      <span className="btn-editorial-content relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </button>
  )
);
Button.displayName = 'Button';
