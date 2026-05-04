import React from 'react';
import { cn } from '@/utils/cn';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /** 左侧装饰 */
  leading?: React.ReactNode;
  /** 右侧装饰 */
  trailing?: React.ReactNode;
  /** 错误信息 */
  error?: string;
  /** 辅助提示 */
  hint?: string;
  label?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({
    leading,
    trailing,
    error,
    hint,
    label,
    className,
    disabled,
    id,
    ...props
  }, ref) => {
    const inputId = id || (label ? label.replace(/\s+/g, '-').toLowerCase() : undefined);

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="text-sm font-medium text-ui-text"
          >
            {label}
          </label>
        )}
        <div className="relative">
          {leading && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-ui-text-muted">
              {leading}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            disabled={disabled}
            className={cn(
              'w-full h-10 px-3 text-sm rounded-lg',
              'bg-ui-elevated border border-ui-border',
              'text-ui-text placeholder:text-ui-text-muted',
              'transition-colors duration-200',
              'focus:outline-none focus:border-ui-accent focus:ring-2 focus:ring-ui-accent/20',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              error && 'border-ui-danger ring-2 ring-ui-danger/20 focus:border-ui-danger focus:ring-ui-danger/20',
              !!leading && 'pl-9',
              !!trailing && 'pr-9',
              className
            )}
            {...props}
          />
          {trailing && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-ui-text-muted">
              {trailing}
            </div>
          )}
        </div>
        {error && (
          <p className="text-xs text-ui-danger">{error}</p>
        )}
        {hint && !error && (
          <p className="text-xs text-ui-text-muted">{hint}</p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
