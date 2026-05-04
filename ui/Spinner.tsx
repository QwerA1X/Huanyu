import React from 'react';
import { cn } from '@/utils/cn';

export interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeMap = {
  sm: 'w-4 h-4 border-2',
  md: 'w-6 h-6 border-2',
  lg: 'w-8 h-8 border-[3px]',
} as const;

export const Spinner: React.FC<SpinnerProps> = ({
  size = 'md', className
}) => (
  <div
    role="status"
    aria-label="加载中"
    className={cn(
      'rounded-full border-ui-border-light',
      'border-t-ui-accent',
      'animate-spin',
      sizeMap[size],
      className
    )}
  >
    <span className="sr-only">加载中...</span>
  </div>
);
