import React from 'react';
import { cn } from '../../utils/cn';

/**
 * Button component with multiple variants and states
 * @param {Object} props - Component props
 * @param {string} props.variant - Button variant (primary, secondary, ghost, outline, danger)
 * @param {string} props.size - Button size (sm, md, lg, xl)
 * @param {boolean} props.loading - Whether button is in loading state
 * @param {boolean} props.disabled - Whether button is disabled
 * @param {React.ReactNode} props.children - Button content
 * @param {string} props.className - Additional CSS classes
 * @param {Object} props.rest - Additional props
 */
const Button = React.forwardRef(({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  children,
  className,
  ...rest
}, ref) => {
  const baseClasses =
    'inline-flex items-center justify-center gap-0 whitespace-nowrap font-semibold rounded-lg transition-[background-color,border-color,color,transform] duration-150 active:translate-y-px disabled:opacity-50 disabled:cursor-not-allowed disabled:active:translate-y-0';

  // Ink & Cobalt, matching the marketing site's btn-primary / btn-secondary / btn-ink.
  const variants = {
    primary: 'bg-cobalt text-white hover:bg-cobalt-hover shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]',
    ink: 'bg-ink text-paper hover:bg-ink/85',
    secondary: 'bg-surface border border-line text-ink hover:border-ink/25 hover:bg-ink/[0.03]',
    ghost: 'text-ink/80 hover:bg-ink/5 hover:text-ink',
    outline: 'border border-ink/15 text-ink hover:border-ink/30 hover:bg-ink/[0.03]',
    danger: 'bg-red-600 hover:bg-red-700 text-white',
  };

  const sizes = {
    sm: 'h-8 px-3 text-[13px]',
    md: 'h-9 px-3.5 text-sm',
    lg: 'h-11 px-5 text-[15px]',
    xl: 'h-12 px-6 text-[15px]',
  };
  
  const loadingSpinner = (
    <svg
      className="animate-spin -ml-1 mr-2 h-4 w-4"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
  
  return (
    <button
      ref={ref}
      className={cn(
        baseClasses,
        variants[variant],
        sizes[size],
        className
      )}
      disabled={disabled || loading}
      {...rest}
    >
      {loading && loadingSpinner}
      {children}
    </button>
  );
});

Button.displayName = 'Button';

export default Button; 