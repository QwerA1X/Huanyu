import React, { useRef, useEffect, useCallback } from 'react';
import { cn } from '@/utils/cn';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
  hint?: string;
  label?: string;
  /** 最小行数 */
  minRows?: number;
  /** 最大行数(超出滚动) */
  maxRows?: number;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({
    error,
    hint,
    label,
    minRows = 3,
    maxRows,
    className,
    disabled,
    id,
    onChange,
    ...props
  }, ref) => {
    const internalRef = useRef<HTMLTextAreaElement | null>(null);
    const textareaId = id || (label ? label.replace(/\s+/g, '-').toLowerCase() : undefined);

    const autoResize = useCallback(() => {
      const el = internalRef.current;
      if (!el || !maxRows) return;

      // Reset height to recalculate
      el.style.height = 'auto';

      const lineHeight = parseFloat(getComputedStyle(el).lineHeight) || 20;
      const paddingTop = parseFloat(getComputedStyle(el).paddingTop) || 0;
      const paddingBottom = parseFloat(getComputedStyle(el).paddingBottom) || 0;
      const minHeight = lineHeight * minRows + paddingTop + paddingBottom;
      const maxHeight = lineHeight * maxRows + paddingTop + paddingBottom;

      const scrollHeight = el.scrollHeight;
      el.style.height = `${Math.min(Math.max(scrollHeight, minHeight), maxHeight)}px`;
    }, [minRows, maxRows]);

    useEffect(() => {
      autoResize();
    }, [props.value, autoResize]);

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      autoResize();
      onChange?.(e);
    };

    // Merge refs
    const setRefs = useCallback(
      (el: HTMLTextAreaElement | null) => {
        internalRef.current = el;
        if (typeof ref === 'function') {
          ref(el);
        } else if (ref) {
          (ref as React.MutableRefObject<HTMLTextAreaElement | null>).current = el;
        }
      },
      [ref]
    );

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={textareaId}
            className="text-sm font-medium text-ui-text"
          >
            {label}
          </label>
        )}
        <textarea
          ref={setRefs}
          id={textareaId}
          disabled={disabled}
          rows={minRows}
          onChange={handleChange}
          className={cn(
            'w-full min-h-[80px] px-3 py-2 text-sm rounded-lg resize-none',
            'bg-ui-elevated border border-ui-border',
            'text-ui-text placeholder:text-ui-text-muted',
            'transition-colors duration-200',
            'focus:outline-none focus:border-ui-accent focus:ring-2 focus:ring-ui-accent/20',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            error && 'border-ui-danger ring-2 ring-ui-danger/20 focus:border-ui-danger focus:ring-ui-danger/20',
            className
          )}
          {...props}
        />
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

Textarea.displayName = 'Textarea';
