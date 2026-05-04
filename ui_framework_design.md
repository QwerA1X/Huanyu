# 通用 UI 框架设计文档

> 代号：Neutral UI | 暗色优先 | 极简现代 | 基础组件 + 布局

---

## 0. 设计目标

从现有寰宇沙盘项目中抽取出不依赖武侠主题的通用 UI 基础设施，满足以下约束：

- **主题无关**：组件不引用 `wuxia-*`、`ink-*` 等特定主题色
- **暗色优先**：默认深色，通过 CSS 变量切换亮色
- **极简现代**：无装饰性元素，线性/弥散阴影，低视觉噪声
- **响应式**：一套代码覆盖桌面端三栏和移动端单栏
- **零外部依赖**：仅依赖 Tailwind CSS + React，不引入第三方 UI 库

---

## 1. Design Tokens

### 1.1 色彩体系

采用 **Slate + Neutral** 双灰阶 + **品牌色** 三层结构，完全由 CSS 变量驱动。

```css
/* ===== neutral-ui/theme.css ===== */

:root {
  /* ── 表面色（Surface）── */
  --ui-bg-base:         12 12 13;      /* 最深底 */
  --ui-bg-elevated:     22 22 24;      /* 悬浮面板 */
  --ui-bg-overlay:       0  0  0;      /* 遮罩背景 */

  /* ── 边框 ── */
  --ui-border-default:  40 40 44;      /* 默认边框 */
  --ui-border-subtle:   30 30 34;      /* 淡边框 */
  --ui-border-strong:   60 60 66;      /* 强调边框 */

  /* ── 文字 ── */
  --ui-text-primary:   238 238 240;    /* 主文字 */
  --ui-text-secondary: 160 160 170;    /* 次级文字 */
  --ui-text-tertiary:  100 100 108;    /* 禁用/占位 */
  --ui-text-inverse:    12  12  13;    /* 反转文字(浅底深字) */

  /* ── 品牌/强调 ── */
  --ui-accent:          99 130 246;    /* 蓝 */
  --ui-accent-hover:   129 155 255;
  --ui-accent-muted:    99 130 246 / 0.15;

  --ui-success:         74 222 128;
  --ui-warning:        250 204  21;
  --ui-danger:         248 113 113;
  --ui-info:            96 180 250;

  /* ── 间距阶梯 ── */
  --ui-space-1:   4px;
  --ui-space-2:   8px;
  --ui-space-3:  12px;
  --ui-space-4:  16px;
  --ui-space-5:  20px;
  --ui-space-6:  24px;
  --ui-space-8:  32px;
  --ui-space-10: 40px;

  /* ── 圆角阶梯 ── */
  --ui-radius-sm:    4px;
  --ui-radius-md:    8px;
  --ui-radius-lg:   12px;
  --ui-radius-xl:   16px;
  --ui-radius-full: 9999px;

  /* ── 阴影 ── */
  --ui-shadow-sm:  0 1px 2px 0 rgb(0 0 0 / 0.3);
  --ui-shadow-md:  0 4px 6px -1px rgb(0 0 0 / 0.4), 0 2px 4px -2px rgb(0 0 0 / 0.3);
  --ui-shadow-lg:  0 10px 15px -3px rgb(0 0 0 / 0.5), 0 4px 6px -4px rgb(0 0 0 / 0.4);
  --ui-shadow-xl:  0 20px 40px -5px rgb(0 0 0 / 0.6);

  /* ── 过渡 ── */
  --ui-duration-fast:   150ms;
  --ui-duration-normal: 200ms;
  --ui-duration-slow:   300ms;
  --ui-easing-default:  cubic-bezier(0.4, 0, 0.2, 1);

  /* ── 字体 ── */
  --ui-font-sans:  "Inter", "Noto Sans SC", system-ui, -apple-system, sans-serif;
  --ui-font-mono:  "JetBrains Mono", "Fira Code", ui-monospace, monospace;
}

/* ── 亮色覆盖 ── */
:root.light {
  --ui-bg-base:         248 248 250;
  --ui-bg-elevated:     255 255 255;
  --ui-bg-overlay:        0   0   0;

  --ui-border-default:  226 226 232;
  --ui-border-subtle:   240 240 244;
  --ui-border-strong:   200 200 210;

  --ui-text-primary:    14  14  18;
  --ui-text-secondary:  100 100 112;
  --ui-text-tertiary:   170 170 178;
  --ui-text-inverse:   238 238 240;

  --ui-shadow-sm:  0 1px 2px 0 rgb(0 0 0 / 0.05);
  --ui-shadow-md:  0 4px 6px -1px rgb(0 0 0 / 0.06), 0 2px 4px -2px rgb(0 0 0 / 0.04);
  --ui-shadow-lg:  0 10px 15px -3px rgb(0 0 0 / 0.08), 0 4px 6px -4px rgb(0 0 0 / 0.04);
  --ui-shadow-xl:  0 20px 40px -5px rgb(0 0 0 / 0.12);
}
```

**Tailwind 映射**（`tailwind.config.cjs` 新增）：

```js
colors: {
  'ui-base':        'rgb(var(--ui-bg-base) / <alpha-value>)',
  'ui-elevated':    'rgb(var(--ui-bg-elevated) / <alpha-value>)',
  'ui-overlay':     'rgb(var(--ui-bg-overlay) / <alpha-value>)',
  'ui-border':      'rgb(var(--ui-border-default) / <alpha-value>)',
  'ui-border-light':'rgb(var(--ui-border-subtle) / <alpha-value>)',
  'ui-border-strong':'rgb(var(--ui-border-strong) / <alpha-value>)',
  'ui-text':        'rgb(var(--ui-text-primary) / <alpha-value>)',
  'ui-text-secondary':'rgb(var(--ui-text-secondary) / <alpha-value>)',
  'ui-text-muted':   'rgb(var(--ui-text-tertiary) / <alpha-value>)',
  'ui-accent':       'rgb(var(--ui-accent) / <alpha-value>)',
},
```

### 1.2 排版层级

```
层级        | 字号    | 字重    | 行高  | 用途
────────────┼─────────┼─────────┼───────┼───────────
Heading 1   | 24px    | 600     | 1.3   | 页面标题
Heading 2   | 18px    | 600     | 1.35  | 区块标题
Heading 3   | 15px    | 600     | 1.4   | 子标题
Body        | 14px    | 400     | 1.55  | 正文
Body Small  | 13px    | 400     | 1.5   | 辅助说明
Caption     | 12px    | 400     | 1.4   | 标签/注释
Code        | 13px    | 400     | 1.5   | 代码/等宽

全部使用 Tailwind 原生类:
text-2xl font-semibold (H1)
text-lg font-semibold  (H2)
text-base font-semibold (H3)
text-sm                 (Body)
text-xs                 (Caption)
font-mono text-sm       (Code)
```

不再沿用自定义字号缩放系统（原 `构建区域文字样式` 的动态 `Math.round(基础字号 * ratio)` 逻辑），改为直接使用标准 Tailwind 类。

---

## 2. 布局系统

### 2.1 核心布局：`AppShell`

`<AppShell>` 是框架的顶层布局组件，提供以下插槽：

```
AppShell
├── header?    : ReactNode   （顶部导航栏）
├── sidebar?   : ReactNode   （左侧固定栏）
├── children   : ReactNode   （主内容区，弹性填充）
├── aside?     : ReactNode   （右侧固定栏）
└── footer?    : ReactNode   （底部控制栏/移动端菜单）
```

**桌面端 (≥768px)**：

```
┌──────────────────────────────────────────────┐
│  header (h: 52px, 固定)                      │
├────────┬─────────────────────┬───────────────┤
│sidebar │   main (flex-1)    │    aside      │
│w:220px │   min-w-0          │    w:220px    │
│        │   overflow-y-auto  │               │
│        │                    │               │
│        │                    │               │
├────────┴─────────────────────┴───────────────┤
│  footer (h: 40px, 可选)                      │
└──────────────────────────────────────────────┘
```

**移动端 (<768px)**：

```
┌──────────────────────────┐
│  header (h: 48px)        │
├──────────────────────────┤
│                          │
│   main (flex-1, 全宽)    │
│                          │
├──────────────────────────┤
│  footer (h: 56px)        │  ← 底部标签栏
└──────────────────────────┘

sidebar / aside → 以 Sheet/Drawer 形式从左侧/右侧滑出
```

### 2.2 AppShell 实现

```tsx
// components/ui/AppShell.tsx

interface AppShellProps {
  header?: React.ReactNode;
  sidebar?: React.ReactNode;
  aside?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  /** 移动端侧栏打开状态 */
  sidebarOpen?: boolean;
  asideOpen?: boolean;
  onSidebarToggle?: () => void;
  onAsideToggle?: () => void;
}

const AppShell: React.FC<AppShellProps> = ({
  header, sidebar, aside, footer, children,
  sidebarOpen, asideOpen, onSidebarToggle, onAsideToggle
}) => {
  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-ui-base text-ui-text">
      {/* Header */}
      {header && (
        <header className="shrink-0 h-[48px] md:h-[52px] border-b border-ui-border
                           bg-ui-elevated/80 backdrop-blur-md z-30">
          {header}
        </header>
      )}

      {/* Body */}
      <div className="flex-1 flex min-h-0">
        {/* Sidebar - Desktop: fixed width | Mobile: overlay sheet */}
        {sidebar && (
          <>
            {/* Desktop sidebar */}
            <aside className="hidden md:flex w-[220px] shrink-0 flex-col
                              border-r border-ui-border bg-ui-base/60">
              {sidebar}
            </aside>
            {/* Mobile sheet */}
            {sidebarOpen && (
              <Sheet side="left" onClose={onSidebarToggle!}>
                {sidebar}
              </Sheet>
            )}
          </>
        )}

        {/* Main */}
        <main className="flex-1 min-w-0 overflow-y-auto">
          {children}
        </main>

        {/* Aside - same pattern as sidebar */}
        {aside && (
          <>
            <aside className="hidden md:flex w-[220px] shrink-0 flex-col
                              border-l border-ui-border bg-ui-base/60">
              {aside}
            </aside>
            {asideOpen && (
              <Sheet side="right" onClose={onAsideToggle!}>
                {aside}
              </Sheet>
            )}
          </>
        )}
      </div>

      {/* Footer - Mobile bottom bar */}
      {footer && (
        <footer className="md:hidden shrink-0 h-14 border-t border-ui-border
                           bg-ui-elevated/90 backdrop-blur-md safe-area-bottom">
          {footer}
        </footer>
      )}
    </div>
  );
};
```

### 2.3 移动端 Sheet 组件

从左侧/右侧滑出的覆盖面板，对应现有 `Mobile*` 弹窗的模式。

```tsx
interface SheetProps {
  side: 'left' | 'right';
  onClose: () => void;
  children: React.ReactNode;
}

// 实现要点:
// - fixed inset-0 z-40
// - 遮罩: bg-ui-overlay/50 backdrop-blur-sm
// - 面板: w-[85vw] max-w-[360px] bg-ui-base border-ui-border shadow-xl
// - 过渡: translateX + opacity, 300ms
// - 点击遮罩关闭
// - Esc 关闭
```

### 2.4 弹窗模态层

统一弹窗容器，替代当前项目中各弹窗自行管理遮罩+定位的现状。

```tsx
interface ModalProps {
  open: boolean;
  onClose: () => void;
  /** 'default' | 'sheet' | 'alert' */
  variant?: 'default' | 'sheet' | 'alert';
  /** 'sm' 384px | 'md' 512px | 'lg' 672px | 'xl' 864px */
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  title?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}
```

**层级系统** (Z-Index):

```
z-0   : 主内容区（默认）
z-10  : 悬浮元素（tooltip、dropdown）
z-20  : sticky 头部
z-30  : Sheet 遮罩层
z-40  : Sheet 面板 / Modal 遮罩层
z-50  : Modal 面板 / Toast 通知
z-60  : Alert 对话框（最高优先级）
```

---

## 3. 基础组件

以下组件全部使用 `ui-*` 前缀 CSS 变量，不包含任何武侠主题引用。

### 3.1 Button

```tsx
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
}
```

**状态矩阵**:

| 状态 | primary | secondary | ghost | danger |
|------|---------|-----------|-------|--------|
| default | bg-accent text-white | bg-ui-elevated border text-ui-text | 无背景 text-ui-text-secondary | bg-danger/15 text-danger border-danger/30 |
| hover | bg-accent-hover | bg-ui-border-subtle | bg-ui-border-subtle text-ui-text | bg-danger/25 |
| active | scale-[0.98] | scale-[0.98] | scale-[0.98] | scale-[0.98] |
| disabled | opacity-50 cursor-not-allowed | 同 | 同 | 同 |
| loading | 显示 spinner + 保持宽度 | 同 | 同 | 同 |

**尺寸**:
- sm: h-8 px-3 text-xs rounded-md gap-1.5
- md: h-10 px-4 text-sm rounded-lg gap-2 (默认)
- lg: h-12 px-6 text-base rounded-lg gap-2.5

**与现有 GameButton 的差异**：
- 移除 `skewX` 倾斜变换
- 移除装饰性角落方块的 hover 效果
- 移除 `wuxia-gold/wuxia-cyan/wuxia-red` 颜色
- 新增 `ghost` 变体、`loading` 状态、`icon` 插槽

### 3.2 Input

```tsx
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /** 左侧图标或文字 */
  leading?: React.ReactNode;
  /** 右侧图标/按钮 */
  trailing?: React.ReactNode;
  /** 错误状态 */
  error?: string;
  /** 下方提示文字 */
  hint?: string;
  label?: string;
}
```

**状态**: default / focus(border-accent + ring-1) / error(border-danger) / disabled
**尺寸**: h-10 px-3 text-sm rounded-lg (唯一尺寸)

### 3.3 Textarea

与 Input 一致的视觉风格，支持 `minRows` / `maxRows` 自动伸缩。

### 3.4 Select

在现有 `InlineSelect` 基础上重构：

```tsx
interface SelectProps<T extends string = string> {
  value: T;
  options: { value: T; label: string; disabled?: boolean }[];
  onChange: (value: T) => void;
  placeholder?: string;
  disabled?: boolean;
  error?: string;
}
```

**变更**: 去掉 `wuxia-gold` 颜色，统一为 `ui-accent` / `ui-border` / `ui-text`。

### 3.5 Toggle / Switch

现有 `ToggleSwitch` 结构优良，仅替换颜色令牌：

- off: `bg-ui-border-subtle` + 灰点 → on: `bg-ui-accent` + 白点
- 尺寸: h-6 w-11 (当前 h-8 w-14 偏大，提供 size prop)

```tsx
interface ToggleProps {
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  size?: 'sm' | 'md';
  label?: string;
}
```

### 3.6 Checkbox / Radio

新增组件，当前项目缺失。

### 3.7 Badge / Tag

```tsx
interface BadgeProps {
  variant?: 'default' | 'accent' | 'success' | 'warning' | 'danger';
  size?: 'sm' | 'md';
  children: React.ReactNode;
}
```

替代各处散落的 `<span>` 拼凑的颜色标签。

### 3.8 Toast

```tsx
// 命令式调用
toast.success('操作成功');
toast.error('操作失败', { title: '错误' });
toast.info('提示信息');

// 或声明式
<ToastProvider>
  <App />
</ToastProvider>
```

**位置**: 右下角 (desktop) / 顶部居中 (mobile)
**行为**: 3 秒自动消失，支持手动关闭
**动画**: translateY + opacity fade

### 3.9 Spinner

```tsx
interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}
// 纯 CSS border 旋转动画，不依赖 SVG 文件
```

### 3.10 EmptyState

```tsx
interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;  // 如 <Button>创建</Button>
}
```

**统一空状态样式**:
```
┌──────────────────────────┐
│                          │
│         [icon]           │
│      暂无数据             │
│   点击下方按钮创建第一条    │
│      [action]            │
│                          │
└──────────────────────────┘
```

---

## 4. 从现有项目迁移指南

### 4.1 可直接复用（去武侠化后）

| 现有组件 | 迁移目标 | 改动量 |
|---------|---------|--------|
| `ToggleSwitch` | `Toggle` | 极小 — 替换颜色类名 |
| `InlineSelect` | `Select` | 小 — 替换 `wuxia-gold` → `ui-accent` |
| `InAppConfirmModal` | `Modal variant="alert"` | 中 — 重构为通用 Modal |
| `BookLoader` | `Spinner` | 可保留作为可选加载动画 |
| `Icons` | 保留 | SVG 内容无需改动 |
| `OrnateBorder` | 移除 | 极简风不需要装饰边框 |
| `rarityStyles` | 保留 | 游戏逻辑相关，与 UI 框架无关 |
| `root-theme.css` 极简色部分 | `theme.css` | 已就绪，直接迁移 |

### 4.2 需要重写

| 现有组件 | 原因 |
|---------|------|
| `GameButton` | `skewX` 倾斜 + 装饰方块的武侠风格，需重写为 `Button` |
| 各弹窗组件 | 各自实现遮罩/关闭逻辑，需统一为 `<Modal>` 包裹 |
| `App.tsx` 布局部分 | 三栏布局硬编码，需替换为 `<AppShell>` |
| `LeftPanel` / `RightPanel` | 颜色/字体直接引用武侠色，需改为 `ui-*` token |
| `TopBar` | DetailCard 展开逻辑可复用，但颜色需替换 |
| `MobileQuickMenu` | 结构可复用，颜色需替换为 `ui-*` |

### 4.3 实施步骤建议

```
Phase 1: 基础设施
  ├── 创建 ui/ 目录，引入 theme.css
  ├── 升级 tailwind.config.cjs 添加 ui-* 颜色映射
  ├── 实现 Spinner, EmptyState, Badge
  └── 实现 Button (替代 GameButton)

Phase 2: 表单组件
  ├── 实现 Input, Textarea
  ├── 重构 InlineSelect → Select
  ├── 重构 ToggleSwitch → Toggle
  └── 实现 Checkbox, Radio

Phase 3: 容器组件
  ├── 实现 Modal (统一所有弹窗容器)
  ├── 实现 Sheet (移动端侧出面板)
  ├── 实现 Toast 系统
  └── 实现 AppShell (统一布局)

Phase 4: 游戏 UI 迁移
  ├── 替换 App.tsx 布局为 AppShell
  ├── 逐个弹窗替换为 Modal + 新基础组件
  ├── 替换 LeftPanel/RightPanel 内部颜色
  └── 移除 Wuxia 主题残留
```

---

## 5. 目录结构

```
src/
└── ui/
    ├── theme.css              # 所有 CSS 变量定义
    ├── index.ts               # 统一导出
    ├── AppShell.tsx           # 顶层布局
    ├── Modal.tsx              # 弹窗容器
    ├── Sheet.tsx              # 移动端侧面板
    ├── Button.tsx
    ├── Input.tsx
    ├── Textarea.tsx
    ├── Select.tsx             # 基于 InlineSelect 重构
    ├── Toggle.tsx             # 基于 ToggleSwitch 重构
    ├── Checkbox.tsx           # 新增
    ├── Radio.tsx              # 新增
    ├── Badge.tsx              # 新增
    ├── Spinner.tsx            # 新增
    ├── EmptyState.tsx         # 新增
    ├── Toast.tsx              # 新增
    └── ToastProvider.tsx      # 新增
```

每个组件文件格式：

```tsx
// Button.tsx - 约 60 行
import React from 'react';

interface ButtonProps { ... }

const variantStyles = { ... };
const sizeStyles = { ... };

export const Button: React.FC<ButtonProps> = ({ ... }) => {
  return (
    <button className={cn(base, variantStyles[variant], sizeStyles[size], className)} ...>
      {loading && <Spinner size="sm" />}
      {icon && !loading && <span>{icon}</span>}
      {children}
    </button>
  );
};
```

---

## 6. 设计原则 Checklist

每个组件在实现时需满足：

- [ ] 所有颜色通过 `ui-*` CSS 变量或 Tailwind `ui-*` 类引用，不出现硬编码色值
- [ ] 支持 `className` 透传，允许外部覆盖样式
- [ ] 所有交互状态有视觉反馈（hover / active / focus-visible / disabled）
- [ ] `focus-visible` 时显示 `ring-2 ring-ui-accent/50` 轮廓
- [ ] 移动端触摸目标 ≥ 44×44px（如按钮高度至少 h-10）
- [ ] 提供 `disabled` 状态，包含 `cursor-not-allowed opacity-50`
- [ ] 暗色/亮色双模式均可见（通过 `:root.light` 切换）
- [ ] 使用 `forwardRef` 暴露底层 DOM ref（表单组件必须）
- [ ] Props 命名与原生 HTML 属性一致（如 `disabled` 而非 `isDisabled`）
- [ ] 无任何 `wuxia-*`、`ink-*` 或 `rgba(230,200,110,...)` 引用
