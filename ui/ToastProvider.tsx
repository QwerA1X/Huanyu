import React, { createContext, useCallback, useContext, useState } from 'react';
import { cn } from '@/utils/cn';
import { generateId } from '@/utils/id';

export interface ToastOptions {
  title?: string;
  duration?: number;
}

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
  title?: string;
  duration: number;
}

interface ToastContextValue {
  toast: {
    success: (msg: string, opts?: ToastOptions) => void;
    error: (msg: string, opts?: ToastOptions) => void;
    warning: (msg: string, opts?: ToastOptions) => void;
    info: (msg: string, opts?: ToastOptions) => void;
  };
}

const ToastContext = createContext<ToastContextValue | null>(null);

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};

const typeStyles: Record<ToastType, string> = {
  success: 'border-ui-success/30 bg-ui-success/10',
  error: 'border-ui-danger/30 bg-ui-danger/10',
  warning: 'border-ui-warning/30 bg-ui-warning/10',
  info: 'border-ui-info/30 bg-ui-info/10',
};

const iconMap: Record<ToastType, string> = {
  success: '✓',
  error: '✕',
  warning: '⚠',
  info: 'ℹ',
};

const ToastItemComponent: React.FC<ToastItem & { onDismiss: () => void }> = ({
  type,
  message,
  title,
  onDismiss,
}) => (
  <div
    className={cn(
      'pointer-events-auto flex items-start gap-3 w-80 max-w-[calc(100vw-2rem)]',
      'p-4 rounded-lg border backdrop-blur-sm bg-ui-elevated',
      typeStyles[type]
    )}
    role="alert"
  >
    <span className="text-sm mt-0.5 shrink-0">{iconMap[type]}</span>
    <div className="flex-1 min-w-0">
      {title && (
        <p className="text-sm font-semibold text-ui-text">{title}</p>
      )}
      <p className="text-sm text-ui-text-secondary">{message}</p>
    </div>
    <button
      onClick={onDismiss}
      className="shrink-0 text-ui-text-muted hover:text-ui-text p-0.5 transition-colors"
      aria-label="关闭"
    >
      {'✕'}
    </button>
  </div>
);

/** Wraps a toast item with enter animation */
const ToastItemWrapper: React.FC<{
  item: ToastItem;
  exiting: boolean;
  onDismiss: () => void;
}> = ({ item, exiting, onDismiss }) => {
  const [show, setShow] = React.useState(false);

  React.useEffect(() => {
    const raf = requestAnimationFrame(() => setShow(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      className={cn(
        'transition-all duration-[--ui-duration-slow]',
        !show && !exiting && 'translate-y-2 opacity-0',
        exiting && 'opacity-0 translate-x-4 scale-95'
      )}
      style={{ transitionTimingFunction: 'var(--ui-easing-soft)' }}
    >
      <ToastItemComponent
        id={item.id}
        type={item.type}
        message={item.message}
        title={item.title}
        duration={item.duration}
        onDismiss={onDismiss}
      />
    </div>
  );
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [exitingIds, setExitingIds] = useState<Set<string>>(new Set());

  const startExit = useCallback((id: string) => {
    setExitingIds(prev => new Set(prev).add(id));
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
      setExitingIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }, 300);
  }, []);

  const addToast = useCallback(
    (type: ToastType, message: string, opts?: ToastOptions) => {
      const id = generateId();
      const duration = opts?.duration ?? 3000;
      setToasts((prev) => [
        ...prev,
        { id, type, message, title: opts?.title, duration },
      ]);
      setTimeout(() => {
        startExit(id);
      }, duration);
    },
    []
  );

  const removeToast = useCallback((id: string) => {
    startExit(id);
  }, [startExit]);

  const toast = {
    success: (msg: string, opts?: ToastOptions) =>
      addToast('success', msg, opts),
    error: (msg: string, opts?: ToastOptions) =>
      addToast('error', msg, opts),
    warning: (msg: string, opts?: ToastOptions) =>
      addToast('warning', msg, opts),
    info: (msg: string, opts?: ToastOptions) =>
      addToast('info', msg, opts),
  };

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      {/* Toast 渲染区 */}
      <div
        className={cn(
          'fixed z-50 flex flex-col-reverse gap-2 pointer-events-none',
          'bottom-4 right-4',
          'md:bottom-6 md:right-6'
        )}
        aria-live="polite"
        aria-label="通知"
      >
        {toasts.map((t) => (
          <ToastItemWrapper
            key={t.id}
            item={t}
            exiting={exitingIds.has(t.id)}
            onDismiss={() => startExit(t.id)}
          />
        ))}
      </div>
    </ToastContext.Provider>
  );
};
