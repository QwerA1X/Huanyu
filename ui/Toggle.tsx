import React from 'react';
import { cn } from '@/utils/cn';

export interface ToggleProps {
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  size?: 'sm' | 'md';
  label?: string;
  className?: string;
}

const trackSizes: Record<string, string> = {
  sm: 'w-9 h-5',
  md: 'w-11 h-6',
};

const thumbSizes: Record<string, string> = {
  sm: 'w-3.5 h-3.5',
  md: 'w-4 h-4',
};

const thumbTranslations: Record<string, { off: string; on: string }> = {
  sm: { off: 'translate-x-0.5', on: 'translate-x-[18px]' },
  md: { off: 'translate-x-1', on: 'translate-x-6' },
};

export const Toggle: React.FC<ToggleProps> = ({
  checked,
  onChange,
  disabled = false,
  size = 'md',
  label,
  className,
}) => {
  const isKeyPressRef = React.useRef(false);

  const handleToggle = () => {
    if (isKeyPressRef.current) return;
    if (!disabled) onChange(!checked);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      isKeyPressRef.current = true;
      if (!disabled) onChange(!checked);
      requestAnimationFrame(() => { isKeyPressRef.current = false; });
    }
  };

  return (
    <label
      className={cn(
        'inline-flex items-center gap-2 cursor-pointer select-none',
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
    >
      <div
        role="switch"
        aria-checked={checked}
        tabIndex={disabled ? -1 : 0}
        onClick={handleToggle}
        onKeyDown={handleKeyDown}
        className={cn(
          'relative inline-flex shrink-0 rounded-full transition-colors duration-150',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent/50 focus-visible:ring-offset-2 focus-visible:ring-offset-ui-base',
          trackSizes[size],
          checked ? 'bg-ui-accent' : 'bg-ui-border-light',
          disabled && 'pointer-events-none'
        )}
      >
        <span
          className={cn(
            'absolute top-1/2 -translate-y-1/2 rounded-full bg-white border border-ui-border',
            'transition-transform duration-[--ui-duration-fast]',
            thumbSizes[size],
            checked
              ? thumbTranslations[size]!.on
              : thumbTranslations[size]!.off
          )}
          style={{ transitionTimingFunction: 'var(--ui-easing-soft)' }}
        />
      </div>
      {label && (
        <span className={cn('text-sm', checked ? 'text-ui-text' : 'text-ui-text-secondary')}>
          {label}
        </span>
      )}
    </label>
  );
};
