import React, { useState, useRef, useEffect, useMemo, useId } from 'react';
import { cn } from '@/utils/cn';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export interface SelectProps<T extends string = string> {
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  disabled?: boolean;
  error?: string;
  className?: string;
  panelClassName?: string;
}

export function Select<T extends string>({
  value,
  options,
  onChange,
  placeholder = '请选择',
  disabled = false,
  error,
  className,
}: SelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [highlightIndex, setHighlightIndex] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();
  const labelId = useId();

  const selected = useMemo(
    () => options.find((o) => o.value === value),
    [options, value]
  );

  const filtered = useMemo(() => {
    if (!search) return options;
    const q = search.toLowerCase();
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, search]);

  // External click / Escape to close
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  // Keyboard navigation
  useEffect(() => {
    if (!open) {
      setHighlightIndex(-1);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightIndex((prev) =>
          prev < filtered.length - 1 ? prev + 1 : 0
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightIndex((prev) =>
          prev > 0 ? prev - 1 : filtered.length - 1
        );
      } else if (e.key === 'Enter' && highlightIndex >= 0) {
        e.preventDefault();
        const opt = filtered[highlightIndex];
        if (opt && !opt.disabled) {
          onChange(opt.value);
          setOpen(false);
        }
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, filtered, highlightIndex, onChange]);

  // Focus search input when opened
  useEffect(() => {
    if (open && searchRef.current) {
      searchRef.current.focus();
    }
    if (!open) {
      setSearch('');
    }
  }, [open]);

  // Disabled closes
  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  return (
    <div className={cn('relative', className)} ref={rootRef}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-labelledby={labelId}
        className={cn(
          'w-full h-10 px-3 text-sm rounded-lg text-left',
          'flex items-center justify-between gap-2',
          'transition-colors duration-200',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent/50',
          error
            ? 'border border-ui-danger ring-2 ring-ui-danger/20'
            : open
              ? 'border border-ui-accent ring-2 ring-ui-accent/20 bg-ui-elevated text-ui-text'
              : 'border border-ui-border bg-ui-elevated text-ui-text hover:border-ui-border-strong',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
      >
        <span className={cn('truncate', !selected && 'text-ui-text-muted')}>
          {selected?.label || placeholder}
        </span>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
          className={cn(
            'w-4 h-4 shrink-0 transition-transform duration-200',
            open ? 'rotate-180 text-ui-accent' : 'text-ui-text-muted'
          )}
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.512a.75.75 0 01-1.08 0L5.21 8.27a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {open && !disabled && (
        <div
          className={cn(
            'absolute left-0 right-0 top-full mt-1 z-20',
            'bg-ui-elevated border border-ui-border rounded-lg shadow-lg',
            'overflow-hidden min-w-48'
          )}
        >
          {/* Search input */}
          <div className="p-1 border-b border-ui-border-light">
            <input
              ref={searchRef}
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setHighlightIndex(0);
              }}
              placeholder="搜索..."
              aria-label="搜索选项"
              className={cn(
                'w-full h-8 px-2 text-sm rounded-md',
                'bg-ui-base text-ui-text placeholder:text-ui-text-muted',
                'outline-none border border-transparent',
                'focus:border-ui-accent/30'
              )}
            />
          </div>

          <div id={listboxId} role="listbox" aria-labelledby={labelId} className="max-h-60 overflow-y-auto py-1">
            {filtered.length === 0 && (
              <div className="px-3 py-2 text-xs text-ui-text-muted">
                暂无可选项
              </div>
            )}
            {filtered.map((option, index) => {
              const isActive = option.value === value;
              const isHighlighted = index === highlightIndex;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  disabled={option.disabled}
                  onClick={() => {
                    if (!option.disabled) {
                      onChange(option.value);
                      setOpen(false);
                    }
                  }}
                  className={cn(
                    'w-full h-10 px-3 flex items-center text-sm rounded-md mx-1 my-0.5',
                    'transition-colors duration-150',
                    option.disabled && 'opacity-40 cursor-not-allowed',
                    isActive && 'bg-ui-accent-muted/15 text-ui-accent font-medium',
                    isHighlighted && !isActive && 'bg-ui-accent-muted/15',
                    !isActive && !isHighlighted && !option.disabled
                      ? 'text-ui-text hover:bg-ui-accent-muted/15'
                      : ''
                  )}
                >
                  <span className="truncate flex-1 text-left">
                    {option.label}
                  </span>
                  {isActive && (
                    <span className="text-xs text-ui-accent/70 shrink-0 ml-2">
                      当前
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {error && (
        <p className="text-xs text-ui-danger mt-1">{error}</p>
      )}
    </div>
  );
}
