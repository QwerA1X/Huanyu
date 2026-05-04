import React, { useState, useRef, useEffect } from 'react';
import { cn } from '@/utils/cn';

export interface TooltipProps {
  content: React.ReactNode;
  /** 'top' | 'bottom' | 'left' | 'right' */
  side?: 'top' | 'bottom' | 'left' | 'right';
  /** 延迟显示，默认 500ms */
  delay?: number;
  children: React.ReactNode;
  className?: string;
}

const sideStyles: Record<string, string> = {
  top:    'bottom-full left-1/2 -translate-x-1/2 mb-2',
  bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
  left:   'right-full top-1/2 -translate-y-1/2 mr-2',
  right:  'left-full top-1/2 -translate-y-1/2 ml-2',
};

export const Tooltip: React.FC<TooltipProps> = ({
  content, side = 'top', delay = 500, children, className
}) => {
  const [visible, setVisible] = useState(false);
  const [flip, setFlip] = useState(false);
  const timerRef = useRef<number | null>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const touchTimerRef = useRef<number | null>(null);

  // Animation mount state
  const [mounted, setMounted] = useState(false);
  const [animVisible, setAnimVisible] = useState(false);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      const raf = requestAnimationFrame(() => setAnimVisible(true));
      return () => cancelAnimationFrame(raf);
    } else {
      setAnimVisible(false);
      const timer = setTimeout(() => setMounted(false), 150);
      return () => clearTimeout(timer);
    }
  }, [visible]);

  const show = () => {
    timerRef.current = window.setTimeout(() => setVisible(true), delay);
  };
  const hide = () => {
    if (timerRef.current != null) clearTimeout(timerRef.current);
    if (touchTimerRef.current != null) clearTimeout(touchTimerRef.current);
    setVisible(false);
  };

  // Touch: long press to show
  const handleTouchStart = () => {
    touchTimerRef.current = window.setTimeout(() => setVisible(true), 500);
  };
  const handleTouchEnd = () => {
    if (touchTimerRef.current != null) clearTimeout(touchTimerRef.current);
  };

  // Viewport collision detection: flip if overflow
  useEffect(() => {
    if (!visible || !tooltipRef.current) return;
    const rect = tooltipRef.current.getBoundingClientRect();
    setFlip(rect.right > window.innerWidth - 8 || rect.bottom > window.innerHeight - 8);
  }, [visible]);

  useEffect(() => {
    return () => {
      if (timerRef.current != null) clearTimeout(timerRef.current);
      if (touchTimerRef.current != null) clearTimeout(touchTimerRef.current);
    };
  }, []);

  return (
    <div
      className={cn('relative inline-flex', className)}
      onMouseEnter={show}
      onMouseLeave={hide}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchMove={handleTouchEnd}
    >
      {children}
      {mounted && (
        <div
          ref={tooltipRef}
          className={cn(
            'absolute z-10 px-3 py-1.5 text-xs rounded-md',
            'bg-ui-elevated border border-ui-border shadow-lg',
            'text-ui-text-secondary whitespace-nowrap',
            'pointer-events-none',
            'transition-[transform,opacity] duration-[--ui-duration-fast]',
            animVisible ? 'translate-y-0 opacity-100' : '-translate-y-0.5 opacity-0',
            flip ? 'bottom-full left-0 mb-2' : sideStyles[side]
          )}
          style={{ transitionTimingFunction: 'var(--ui-easing-soft)' }}
          role="tooltip"
        >
          {content}
        </div>
      )}
    </div>
  );
};
