import React from 'react';
import { cn } from '@/utils/cn';
import { Spinner } from './Spinner';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  /** 左侧图标 */
  icon?: React.ReactNode;
}

const variantStyles: Record<string, string> = {
  primary:
    'bg-ui-accent text-white ' +
    'hover:brightness-110 hover:scale-[1.02] ' +
    'active:scale-[0.98] ' +
    'focus-visible:ring-ui-accent/50',
  secondary:
    'bg-ui-elevated border border-ui-border text-ui-text ' +
    'hover:bg-ui-border-light hover:scale-[1.02] ' +
    'active:scale-[0.98] ' +
    'focus-visible:ring-ui-accent/50',
  ghost:
    'text-ui-text-secondary ' +
    'hover:bg-ui-border-light hover:text-ui-text hover:scale-[1.02] ' +
    'active:scale-[0.98] ' +
    'focus-visible:ring-ui-accent/50',
  danger:
    'bg-ui-danger/15 text-ui-danger border border-ui-danger/30 ' +
    'hover:bg-ui-danger/25 hover:scale-[1.02] ' +
    'active:scale-[0.98] ' +
    'focus-visible:ring-ui-danger/50',
};

const sizeStyles: Record<string, string> = {
  sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-10 px-4 text-sm rounded-lg gap-2',
  lg: 'h-12 px-6 text-base rounded-lg gap-2.5',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({
    variant = 'primary',
    size = 'md',
    loading = false,
    icon,
    className,
    children,
    disabled,
    style,
    ...props
  }, ref) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        disabled={isDisabled}
        className={cn(
          'inline-flex items-center justify-center font-medium',
          'transition-[transform,box-shadow,colors] duration-[--ui-duration-fast]',
          'focus-visible:outline-none focus-visible:ring-2',
          'disabled:cursor-not-allowed disabled:opacity-50',
          variantStyles[variant],
          sizeStyles[size],
          className
        )}
        style={{ transitionTimingFunction: 'var(--ui-easing-soft)', ...style }}
        {...props}
      >
        {loading && <Spinner size="sm" />}
        {icon && !loading && <span className="shrink-0">{icon}</span>}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
