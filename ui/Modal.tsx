import React, { useEffect, useCallback, useRef, useId, useState } from 'react';
import { cn } from '@/utils/cn';
import { Sheet } from './Sheet';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  /** 'dialog': 居中弹窗 | 'sheet': 侧出面板 | 'alert': 确认对话框 */
  variant?: 'dialog' | 'sheet' | 'alert';
  /** 'sm':384px | 'md':512px | 'lg':672px | 'xl':864px | 'full':全屏 */
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  title?: string;
  /** 底部操作区 */
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

const sizeStyles: Record<string, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  full: 'max-w-full mx-4',
};

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  variant = 'dialog',
  size = 'md',
  title,
  footer,
  children,
  className,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();

  // Animation mount state (dialog/alert variants only; sheet delegates to Sheet component)
  const [mounted, setMounted] = useState(false);
  const [animVisible, setAnimVisible] = useState(false);

  useEffect(() => {
    if (variant === 'sheet') return;
    if (open) {
      setMounted(true);
      const raf = requestAnimationFrame(() => setAnimVisible(true));
      return () => cancelAnimationFrame(raf);
    } else {
      setAnimVisible(false);
      const timer = setTimeout(() => setMounted(false), 200);
      return () => clearTimeout(timer);
    }
  }, [open, variant]);

  // Focus trap + Esc to close
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onClose(); return; }
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;
      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    },
    [onClose]
  );

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement;
    document.addEventListener('keydown', handleKeyDown);
    // Focus first focusable element on open
    requestAnimationFrame(() => {
      const focusable = dialogRef.current?.querySelector<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      focusable?.focus();
    });
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open, handleKeyDown]);

  // Lock body scroll (compensate scrollbar width)
  useEffect(() => {
    if (!open) return;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    const prevOverflow = document.body.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;
    document.body.style.overflow = 'hidden';
    document.body.style.paddingRight = `${scrollbarWidth}px`;
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
    };
  }, [open]);

  // Sheet variant delegates to Sheet component
  if (variant === 'sheet') {
    return (
      <Sheet side="right" onClose={onClose} open={open}>
        <div className="flex flex-col h-full">
          {title && (
            <div className="shrink-0 px-4 py-3 border-b border-ui-border">
              <h2 className="text-lg font-semibold text-ui-text">{title}</h2>
            </div>
          )}
          <div className="flex-1 overflow-y-auto px-4 py-4">{children}</div>
          {footer && (
            <div className="shrink-0 px-4 py-3 border-t border-ui-border flex justify-end gap-2">
              {footer}
            </div>
          )}
        </div>
      </Sheet>
    );
  }

  if (!mounted) return null;

  return (
    <div ref={dialogRef} className="fixed inset-0 z-50 flex items-center justify-center" role="dialog" aria-modal="true" aria-labelledby={title ? titleId : undefined}>
      {/* Backdrop */}
      <div
        className={cn(
          'absolute inset-0 bg-ui-overlay/50 backdrop-blur-sm',
          'transition-opacity duration-[--ui-duration-normal]',
          animVisible ? 'opacity-100' : 'opacity-0'
        )}
        style={{ transitionTimingFunction: 'var(--ui-easing-snappy)' }}
        onClick={onClose}
      />

      {/* Panel */}
      <div
        className={cn(
          'relative w-full rounded-xl border border-ui-border bg-ui-elevated',
          'bg-ui-elevated border border-ui-border',
          'flex flex-col max-h-[90vh]',
          'transition-[transform,opacity] duration-[--ui-duration-normal]',
          animVisible ? 'scale-100 opacity-100' : 'scale-95 opacity-0',
          variant === 'alert' ? 'max-w-sm' : sizeStyles[size],
          className
        )}
        style={{ transitionTimingFunction: 'var(--ui-easing-snappy)' }}
      >
        {/* Title bar */}
        {title && (
          <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-ui-border">
            <h2 id={titleId} className="text-lg font-semibold text-ui-text">{title}</h2>
            <button
              onClick={onClose}
              className={cn(
                'p-1 rounded-md text-ui-text-muted',
                'hover:text-ui-text hover:bg-ui-border-light',
                'transition-colors duration-150'
              )}
              aria-label="关闭"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
              </svg>
            </button>
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4">{children}</div>

        {/* Footer */}
        {footer && (
          <div className="shrink-0 flex justify-end gap-2 px-6 py-4 border-t border-ui-border">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
