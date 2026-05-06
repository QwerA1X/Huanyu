import React from 'react';
import { cn } from '@/utils/cn';
import { Sheet } from './Sheet';

export interface AppShellProps {
  /** 顶部导航栏，桌面 h-[52px] 移动 h-12 */
  header?: React.ReactNode;
  /** 左侧固定栏，桌面 220px，移动端以 Sheet 滑出 */
  sidebar?: React.ReactNode;
  /** 右侧固定栏，桌面 220px，移动端以 Sheet 滑出 */
  aside?: React.ReactNode;
  /** 底部控制栏，仅移动端显示 */
  footer?: React.ReactNode;
  /** 主内容区，弹性填充 */
  children: React.ReactNode;
  /** 移动端侧栏控制 */
  sidebarOpen?: boolean;
  asideOpen?: boolean;
  onSidebarToggle?: () => void;
  onAsideToggle?: () => void;
  className?: string;
}

export const AppShell: React.FC<AppShellProps> = ({
  header,
  sidebar,
  aside,
  footer,
  children,
  sidebarOpen = false,
  asideOpen = false,
  onSidebarToggle,
  onAsideToggle,
  className,
}) => (
  <div
    className={cn(
      'h-screen w-screen flex flex-col overflow-hidden',
      'bg-ui-base text-ui-text',
      className
    )}
  >
    {/* Header */}
    {header && (
      <header
        className={cn(
          'shrink-0 h-12 md:h-[52px] border-b border-ui-border',
          'bg-ui-elevated/80 backdrop-blur-md z-30',
          'flex items-center px-4'
        )}
      >
        {header}
      </header>
    )}

    {/* Body */}
    <div className="flex-1 flex min-h-0">
      {/* Left Sidebar */}
      {sidebar && (
        <>
          {/* Desktop sidebar */}
          <aside
            className={cn(
              'hidden md:flex w-[220px] shrink-0',
              'border-r border-ui-border',
              'bg-ui-base/60 flex-col overflow-y-auto'
            )}
          >
            {sidebar}
          </aside>
          {/* Mobile sheet */}
          {sidebarOpen && onSidebarToggle && (
            <Sheet side="left" onClose={onSidebarToggle}>
              {sidebar}
            </Sheet>
          )}
        </>
      )}

      {/* Main */}
      <main className="flex-1 min-w-0 overflow-y-auto">
        {children}
      </main>

      {/* Right Aside */}
      {aside && (
        <>
          {/* Desktop aside */}
          <aside
            className={cn(
              'hidden md:flex w-[220px] shrink-0',
              'border-l border-ui-border',
              'bg-ui-base/60 flex-col overflow-y-auto'
            )}
          >
            {aside}
          </aside>
          {/* Mobile sheet */}
          {asideOpen && onAsideToggle && (
            <Sheet side="right" onClose={onAsideToggle}>
              {aside}
            </Sheet>
          )}
        </>
      )}
    </div>

    {/* Footer (mobile only) */}
    {footer && (
      <footer
        className={cn(
          'shrink-0 h-14 border-t border-ui-border',
          'bg-ui-elevated/90 backdrop-blur-md md:hidden',
          'pb-[env(safe-area-inset-bottom)]'
        )}
      >
        {footer}
      </footer>
    )}
  </div>
);
