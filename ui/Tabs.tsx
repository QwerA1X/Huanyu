import React, { useRef, useCallback, useState, useEffect } from 'react';
import { cn } from '@/utils/cn';

export interface Tab {
  id: string;
  label: string;
  disabled?: boolean;
  badge?: number;
}

export interface TabsProps {
  tabs: Tab[];
  active: string;
  onChange: (id: string) => void;
  /** 'underline' | 'pills' */
  variant?: 'underline' | 'pills';
  size?: 'sm' | 'md';
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({
  tabs,
  active,
  onChange,
  variant = 'underline',
  size = 'md',
  className,
}) => {
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const [indicatorStyle, setIndicatorStyle] = useState<{ left: number; width: number }>({ left: 0, width: 0 });

  // Update underline indicator position when active tab changes
  useEffect(() => {
    if (variant !== 'underline') return;
    const container = containerRef.current;
    if (!container) return;
    const activeIndex = tabs.findIndex((t) => t.id === active);
    if (activeIndex === -1) return;
    const activeEl = container.children[activeIndex] as HTMLElement | undefined;
    if (!activeEl) return;
    setIndicatorStyle({ left: activeEl.offsetLeft, width: activeEl.offsetWidth });
  }, [active, tabs, variant]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent, currentIndex: number) => {
      const enabled = tabs.filter((t) => !t.disabled);
      if (enabled.length === 0) return;

      let nextIndex: number | null = null;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        const next = enabled.findIndex((t) => t.id === tabs[(currentIndex + 1) % tabs.length]?.id);
        if (next !== -1) {
          const target = enabled[(next === -1 ? 0 : next) % enabled.length]!;
          onChange(target.id);
          const idx = tabs.findIndex((t) => t.id === target.id);
          tabRefs.current[idx]?.focus();
        }
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const prev = enabled.findIndex((t) => t.id === tabs[(currentIndex - 1 + tabs.length) % tabs.length]?.id);
        if (prev !== -1) {
          const target = enabled[(prev === -1 ? 0 : prev) % enabled.length]!;
          onChange(target.id);
          const idx = tabs.findIndex((t) => t.id === target.id);
          tabRefs.current[idx]?.focus();
        }
        return;
      }
      if (e.key === 'Home') {
        e.preventDefault();
        onChange(enabled[0]!.id);
        const idx = tabs.findIndex((t) => t.id === enabled[0]!.id);
        tabRefs.current[idx]?.focus();
        return;
      }
      if (e.key === 'End') {
        e.preventDefault();
        const last = enabled[enabled.length - 1]!;
        onChange(last.id);
        const idx = tabs.findIndex((t) => t.id === last.id);
        tabRefs.current[idx]?.focus();
        return;
      }
    },
    [tabs, onChange]
  );

  const renderTab = (tab: Tab, index: number, isPills: boolean) => {
    const isActive = tab.id === active;
    return (
      <button
        key={tab.id}
        ref={(el) => { tabRefs.current[index] = el; }}
        tabIndex={isActive ? 0 : -1}
        className={cn(
          isPills
            ? 'px-3 py-1.5 text-sm font-medium rounded-md transition-all duration-200'
            : 'px-4 py-2.5 text-sm font-medium transition-colors duration-200',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent/50',
          tab.disabled && 'opacity-50 cursor-not-allowed',
          isActive
            ? (isPills ? 'bg-ui-accent text-white border border-ui-border' : 'text-ui-text')
            : (isPills ? 'text-ui-text-secondary hover:text-ui-text hover:bg-ui-border-light' : 'text-ui-text-secondary hover:text-ui-text')
        )}
        onClick={() => !tab.disabled && onChange(tab.id)}
        onKeyDown={(e) => handleKeyDown(e, index)}
        role="tab"
        aria-selected={isActive}
        disabled={tab.disabled}
      >
        {tab.label}
        {tab.badge != null && (
          <span
            className={cn(
              'ml-1.5 px-1.5 py-0.5 text-[10px] rounded-full font-medium',
              isActive && isPills
                ? 'bg-white/20 text-white'
                : 'bg-ui-accent/15 text-ui-accent'
            )}
          >
            {tab.badge > 99 ? '99+' : tab.badge}
          </span>
        )}
      </button>
    );
  };

  if (variant === 'pills') {
    return (
      <div
        className={cn('inline-flex gap-1 p-1 bg-ui-border-light/50 rounded-lg', className)}
        role="tablist"
      >
        {tabs.map((tab, i) => renderTab(tab, i, true))}
      </div>
    );
  }

  return (
    <div ref={containerRef} className={cn('relative flex border-b border-ui-border gap-0', className)} role="tablist">
      {tabs.map((tab, i) => renderTab(tab, i, false))}
      <div
        className="absolute bottom-0 h-0.5 bg-ui-accent rounded-full transition-[left,width] duration-[--ui-duration-normal]"
        style={{
          left: indicatorStyle.left,
          width: indicatorStyle.width,
          transitionTimingFunction: 'var(--ui-easing-soft)',
        }}
      />
    </div>
  );
};
