import React from 'react';
import { cn } from '@/utils/cn';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  /** 操作按钮 */
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className,
}) => (
  <div
    className={cn(
      'flex flex-col items-center justify-center py-12 px-4 text-center',
      className
    )}
  >
    {icon && (
      <div className="mb-4 text-ui-text-muted">
        {icon}
      </div>
    )}
    <h3 className="text-sm font-semibold text-ui-text mb-1">
      {title}
    </h3>
    {description && (
      <p className="text-sm text-ui-text-secondary max-w-sm mb-4">
        {description}
      </p>
    )}
    {action && (
      <div className="mt-2">
        {action}
      </div>
    )}
  </div>
);
