import React, { useId } from 'react';
import { cn } from '@/utils/cn';

export interface CheckboxProps {
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  label?: string;
  indeterminate?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

const sizeStyles: Record<string, string> = {
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
};

const checkSizes: Record<string, string> = {
  sm: 'text-[10px]',
  md: 'text-xs',
};

export const Checkbox: React.FC<CheckboxProps> = ({
  checked,
  onChange,
  disabled = false,
  label,
  indeterminate = false,
  size = 'md',
  className,
}) => {
  const id = useId();

  const isKeyPressRef = React.useRef(false);

  const handleSelect = () => {
    if (isKeyPressRef.current) return;
    if (!disabled) onChange(!indeterminate ? !checked : true);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      isKeyPressRef.current = true;
      if (!disabled) onChange(!indeterminate ? !checked : true);
      requestAnimationFrame(() => { isKeyPressRef.current = false; });
    }
  };

  return (
    <label
      htmlFor={id}
      className={cn(
        'inline-flex items-center gap-2 cursor-pointer select-none',
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
    >
      <div
        id={id}
        role="checkbox"
        aria-checked={indeterminate ? 'mixed' : checked}
        tabIndex={disabled ? -1 : 0}
        onClick={handleSelect}
        onKeyDown={handleKeyDown}
        className={cn(
          'relative inline-flex shrink-0 items-center justify-center rounded',
          'border transition-colors duration-150',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent/50 focus-visible:ring-offset-2 focus-visible:ring-offset-ui-base',
          sizeStyles[size],
          (checked || indeterminate)
            ? 'bg-ui-accent border-ui-accent'
            : 'bg-ui-elevated border-ui-border',
          disabled && 'pointer-events-none'
        )}
      >
        {checked && !indeterminate && (
          <svg
            className={cn('text-white', checkSizes[size])}
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="3,8 7,12 13,4" />
          </svg>
        )}
        {indeterminate && (
          <svg
            className={cn('text-white', checkSizes[size])}
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          >
            <line x1="3" y1="8" x2="13" y2="8" />
          </svg>
        )}
      </div>
      {label && (
        <span className="text-sm text-ui-text">{label}</span>
      )}
    </label>
  );
};
