import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/cn.js';

const VARIANTS = {
  primary: 'border border-transparent bg-bullish font-semibold text-app hover:brightness-110',
  secondary: 'border border-line bg-surface text-ink hover:border-muted',
  danger: 'border border-transparent bg-bearish font-semibold text-app hover:brightness-110',
  ghost: 'border border-transparent bg-transparent text-muted hover:text-ink',
};

const SIZES = {
  sm: 'h-8 gap-1.5 px-3 text-xs',
  md: 'h-10 gap-2 px-4 text-sm',
  lg: 'h-12 gap-2 px-6 text-base',
};

/**
 * Button — variants: primary | secondary | danger | ghost.
 * Loading shows a spinner, sets `aria-busy` and blocks activation.
 * Focus is always visible for keyboard users.
 */
export const Button = forwardRef(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    type = 'button',
    leftIcon = null,
    rightIcon = null,
    className,
    children,
    ...rest
  },
  ref,
) {
  const isDisabled = disabled || loading;
  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex select-none items-center justify-center rounded-md transition-[filter,border-color,color]',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bullish',
        'disabled:cursor-not-allowed disabled:opacity-50',
        VARIANTS[variant] || VARIANTS.primary,
        SIZES[size] || SIZES.md,
        className,
      )}
      {...rest}
    >
      {loading ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : leftIcon}
      <span>{children}</span>
      {loading ? <span className="sr-only">Loading</span> : rightIcon}
    </button>
  );
});

export default Button;
