import React, { useState, useRef, useEffect } from 'react';
import { cn } from '@/utils/cn';

export interface DropdownMenuProps {
  /** 触发元素 */
  trigger: React.ReactNode;
  /** 'click' | 'hover'，默认 'click' */
  triggerMode?: 'click' | 'hover';
  /** 弹出侧，默认 'bottom' */
  side?: 'bottom' | 'top' | 'left' | 'right';
  align?: 'start' | 'center' | 'end';
  children: React.ReactNode;
  className?: string;
}

export interface DropdownMenuItemProps {
  onClick?: () => void;
  disabled?: boolean;
  /** 危险操作（红色文字） */
  danger?: boolean;
  icon?: React.ReactNode;
  /** 右侧快捷键文字 */
  shortcut?: string;
  children: React.ReactNode;
}

const sideStyles: Record<string, string> = {
  bottom: 'top-full mt-1',
  top: 'bottom-full mb-1',
  left: 'right-full mr-1',
  right: 'left-full ml-1',
};

const alignStyles: Record<string, string> = {
  start: 'left-0',
  center: 'left-1/2 -translate-x-1/2',
  end: 'right-0',
};

export const DropdownMenu: React.FC<DropdownMenuProps> = ({
  trigger,
  triggerMode = 'click',
  side = 'bottom',
  align = 'start',
  children,
  className,
}) => {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const hoverTimerRef = useRef<number | null>(null);
  const menuId = `menu-${Math.random().toString(36).slice(2, 9)}`;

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
      const timer = setTimeout(() => setMounted(false), 150);
      return () => clearTimeout(timer);
    }
  }, [open]);

  // External click to close
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  // Esc + keyboard navigation to close
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); return; }
      // Arrow key navigation within menu items
      const items = itemRefs.current.filter(Boolean) as HTMLButtonElement[];
      if (items.length === 0) return;
      const currentIdx = items.indexOf(document.activeElement as HTMLButtonElement);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        items[(currentIdx + 1) % items.length]?.focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        items[(currentIdx - 1 + items.length) % items.length]?.focus();
      } else if (e.key === 'Home') {
        e.preventDefault();
        items[0]?.focus();
      } else if (e.key === 'End') {
        e.preventDefault();
        items[items.length - 1]?.focus();
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open]);

  const handleMouseEnter = () => {
    if (hoverTimerRef.current != null) clearTimeout(hoverTimerRef.current);
    setOpen(true);
  };
  const handleMouseLeave = () => {
    hoverTimerRef.current = window.setTimeout(() => setOpen(false), 150);
  };
  const handleClick = () => setOpen(!open);

  return (
    <div className={cn('relative inline-flex', className)} ref={menuRef}>
      <div
        onClick={triggerMode === 'click' ? handleClick : undefined}
        onMouseEnter={triggerMode === 'hover' ? handleMouseEnter : undefined}
        onMouseLeave={triggerMode === 'hover' ? handleMouseLeave : undefined}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={open ? menuId : undefined}
        className="cursor-pointer"
      >
        {trigger}
      </div>
      {mounted && (
        <div
          id={menuId}
          className={cn(
            'absolute z-20 min-w-[180px] py-1 rounded-lg',
            'bg-ui-elevated border border-ui-border shadow-lg',
            'transition-[transform,opacity] duration-[--ui-duration-fast]',
            animVisible ? 'scale-100 opacity-100' : 'scale-95 opacity-0',
            sideStyles[side],
            alignStyles[align]
          )}
          style={{ transitionTimingFunction: 'var(--ui-easing-soft)' }}
          role="menu"
          aria-label="下拉菜单"
          onClick={() => setOpen(false)}
        >
          {React.Children.map(children, (child, i) => {
            if (React.isValidElement(child) && child.type === DropdownMenuItem) {
              return React.cloneElement(child as React.ReactElement<any>, {
                ref: (el: HTMLButtonElement | null) => { itemRefs.current[i] = el; },
                tabIndex: -1,
              });
            }
            return child;
          })}
        </div>
      )}
    </div>
  );
};

export const DropdownMenuItem: React.FC<DropdownMenuItemProps> = ({
  onClick,
  disabled,
  danger,
  icon,
  shortcut,
  children,
}) => (
  <button
    className={cn(
      'w-full flex items-center gap-2 px-3 py-2 text-sm text-left',
      'hover:bg-ui-accent-muted/15 transition-colors duration-150',
      'disabled:opacity-50 disabled:cursor-not-allowed',
      danger
        ? 'text-ui-danger hover:bg-ui-danger/15'
        : 'text-ui-text'
    )}
    onClick={onClick}
    disabled={disabled}
    role="menuitem"
  >
    {icon && (
      <span className="w-4 h-4 shrink-0 text-ui-text-secondary">{icon}</span>
    )}
    <span className="flex-1">{children}</span>
    {shortcut && (
      <span className="text-xs text-ui-text-muted ml-4">{shortcut}</span>
    )}
  </button>
);

export const DropdownMenuSeparator: React.FC = () => (
  <div className="h-px bg-ui-border-light my-1" role="separator" />
);

export const DropdownMenuLabel: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <div className="px-3 py-2 text-xs font-semibold text-ui-text-muted uppercase tracking-wider">
    {children}
  </div>
);
