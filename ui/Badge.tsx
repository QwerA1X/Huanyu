import React from 'react';
import { cn } from '@/utils/cn';

export interface BadgeProps {
  variant?: 'default' | 'accent' | 'success' | 'warning' | 'danger' | 'info';
  size?: 'sm' | 'md';
  children: React.ReactNode;
  className?: string;
}

const variantStyles: Record<string, string> = {
  default: 'bg-ui-border-light text-ui-text-secondary',
  accent:  'bg-ui-accent/15 text-ui-accent',
  success: 'bg-ui-success/15 text-ui-success',
  warning: 'bg-ui-warning/15 text-ui-warning',
  danger:  'bg-ui-danger/15 text-ui-danger',
  info:    'bg-ui-info/15 text-ui-info',
};

const sizeStyles: Record<string, string> = {
  sm: 'h-5 px-1.5 text-xs rounded',
  md: 'h-6 px-2 text-xs rounded-md',
};

export const Badge: React.FC<BadgeProps> = ({
  variant = 'default',
  size = 'md',
  children,
  className,
}) => (
  <span
    className={cn(
      'inline-flex items-center font-medium',
      variantStyles[variant],
      sizeStyles[size],
      className
    )}
  >
    {children}
  </span>
);
