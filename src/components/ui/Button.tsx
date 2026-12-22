import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.99]',
  {
    variants: {
      variant: {
        default: 'bg-primary text-white hover:bg-primary/90 shadow-sm',
        secondary:
          'bg-secondary text-white hover:bg-secondary/90 shadow-sm',
        outline:
          'border border-border bg-card hover:bg-slate-100 dark:hover:bg-slate-800/80 text-foreground',
        ghost:
          'hover:bg-slate-100 dark:hover:bg-slate-800/70 text-foreground',
        subtle:
          'bg-primary/10 text-primary hover:bg-primary/15 dark:bg-primary/15 dark:text-indigo-300',
        destructive:
          'bg-destructive text-white hover:bg-destructive/90 shadow-sm',
        success:
          'bg-success text-white hover:bg-success/90 shadow-sm',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8.5 px-3 py-1.5 text-xs rounded-lg',
        lg: 'h-11 px-5 text-base',
        icon: 'h-9 w-9 p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = 'Button';
