import React from 'react';
import { cn } from '../../utils/cn';

/**
 * Badge component for status indicators and labels
 * @param {Object} props - Component props
 * @param {string} props.variant - Badge variant (default, primary, secondary, success, warning, error, outline)
 * @param {string} props.size - Badge size (sm, md, lg)
 * @param {React.ReactNode} props.children - Badge content
 * @param {string} props.className - Additional CSS classes
 * @param {Object} props.rest - Additional props
 */
const Badge = React.forwardRef(({
  variant = 'default',
  size = 'md',
  children,
  className,
  ...rest
}, ref) => {
  const baseClasses = 'inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap';

  // Quiet pills with a status dot, in the style of Vercel and Linear status labels.
  const variants = {
    default: 'border-line bg-ink/[0.03] text-ink/75',
    primary: 'border-cobalt/20 bg-cobalt/[0.06] text-cobalt dark:text-cobalt-soft',
    secondary: 'border-cobalt/20 bg-cobalt/[0.06] text-cobalt dark:text-cobalt-soft',
    success: 'border-emerald-600/20 bg-emerald-600/[0.06] text-emerald-700 dark:text-emerald-400',
    warning: 'border-amber-600/25 bg-amber-500/[0.08] text-amber-800 dark:text-amber-300',
    error: 'border-red-600/20 bg-red-600/[0.06] text-red-700 dark:text-red-400',
    info: 'border-cobalt/20 bg-cobalt/[0.06] text-cobalt dark:text-cobalt-soft',
  };

  const dots = {
    success: 'bg-emerald-500',
    warning: 'bg-amber-500',
    error: 'bg-red-500',
    info: 'bg-cobalt',
  };

  const sizes = {
    sm: 'px-2 py-0.5 text-[11px]',
    md: 'px-2.5 py-0.5 text-xs',
    lg: 'px-3 py-1 text-sm',
  };
  
  return (
    <span
      ref={ref}
      className={cn(
        baseClasses,
        variants[variant],
        sizes[size],
        className
      )}
      {...rest}
    >
      {dots[variant] && <span aria-hidden className={cn('dot', dots[variant])} />}
      {children}
    </span>
  );
});

Badge.displayName = 'Badge';

export default Badge; 