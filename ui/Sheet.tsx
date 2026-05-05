import React, { useEffect, useRef, useId, useState } from 'react';
import { cn } from '@/utils/cn';

export interface SheetProps {
  side: 'left' | 'right';
  onClose: () => void;
  open?: boolean;
  children: React.ReactNode;
  /** 面板宽度，默认 85vw */
  width?: string;
  className?: string;
}

export const Sheet: React.FC<SheetProps> = ({
  side,
  onClose,
  open = true,
  children,
  width = '85vw',
  className,
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();

  // Animation mount state
  const [mounted, setMounted] = useState(false);
  const [animVisible, setAnimVisible] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      const raf = requestAnimationFrame(() => setAnimVisible(true));
      return () => cancelAnimationFrame(raf);
    } else {
      setAnimVisible(false);
      const timer = setTimeout(() => setMounted(false), 250);
      return () => clearTimeout(timer);
    }
  }, [open]);

  // Focus trap + Esc to close
  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onClose(); return; }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;
      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    };
    document.addEventListener('keydown', handler);
    requestAnimationFrame(() => {
      const focusable = panelRef.current?.querySelector<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      focusable?.focus();
    });
    return () => {
      document.removeEventListener('keydown', handler);
      previousFocusRef.current?.focus();
    };
  }, [open, onClose]);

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

  if (!mounted) return null;

  return (
    <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      {/* Backdrop */}
      <div
        className={cn(
          'absolute inset-0 bg-ui-overlay/50 backdrop-blur-sm',
          'transition-opacity duration-[--ui-duration-slow]',
          animVisible ? 'opacity-100' : 'opacity-0'
        )}
        style={{ transitionTimingFunction: 'var(--ui-easing-snappy)' }}
        onClick={onClose}
      />

      {/* Panel */}
      <div
        ref={panelRef}
        className={cn(
          'absolute top-0 bottom-0 bg-ui-base border-ui-border bg-ui-elevated',
          'flex flex-col overflow-hidden',
          'transition-[transform,opacity] duration-[--ui-duration-slow]',
          animVisible
            ? 'translate-x-0 opacity-100'
            : side === 'left' ? '-translate-x-5 opacity-0' : 'translate-x-5 opacity-0',
          side === 'left'
            ? 'left-0 border-r rounded-r-2xl'
            : 'right-0 border-l rounded-l-2xl',
          className
        )}
        style={{
          width,
          maxWidth: width === '85vw' ? '24rem' : undefined,
          transitionTimingFunction: 'var(--ui-easing-snappy)',
        }}
      >
        {children}
      </div>
    </div>
  );
};
