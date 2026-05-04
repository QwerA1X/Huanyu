import React, { useId } from 'react';
import { cn } from '@/utils/cn';

export interface RadioProps<T extends string = string> {
  value: T;
  selected: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  label?: string;
  className?: string;
}

export function Radio<T extends string>({
  value,
  selected,
  onChange,
  disabled = false,
  label,
  className,
}: RadioProps<T>) {
  const id = useId();
  const isSelected = value === selected;

  const isKeyPressRef = React.useRef(false);

  const handleSelect = () => {
    if (isKeyPressRef.current) return;
    if (!disabled) onChange(value);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      isKeyPressRef.current = true;
      if (!disabled) onChange(value);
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
        role="radio"
        aria-checked={isSelected}
        tabIndex={disabled ? -1 : 0}
        onClick={handleSelect}
        onKeyDown={handleKeyDown}
        className={cn(
          'relative inline-flex shrink-0 items-center justify-center',
          'w-5 h-5 rounded-full border transition-colors duration-150',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent/50 focus-visible:ring-offset-2 focus-visible:ring-offset-ui-base',
          isSelected
            ? 'border-ui-accent'
            : 'bg-ui-elevated border-ui-border',
          disabled && 'pointer-events-none'
        )}
      >
        {isSelected && (
          <span className="w-2.5 h-2.5 rounded-full bg-ui-accent" />
        )}
      </div>
      {label && (
        <span className="text-sm text-ui-text">{label}</span>
      )}
    </label>
  );
}
