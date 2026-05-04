# 寰宇沙盘 — 前端 UI 架构文档

> 版本：V1.0 | 2026-05-02 | 本文档为项目的 UI 层唯一事实来源
>
> 覆盖范围：现状分析、目标设计系统、组件规范、布局架构、迁移方案

---

## 目录

- [第一部分：现状分析](#第一部分现状分析)
  - [1.1 项目概览](#11-项目概览)
  - [1.2 技术栈](#12-技术栈)
  - [1.3 当前 UI 架构](#13-当前-ui-架构)
  - [1.4 当前组件清单](#14-当前组件清单)
  - [1.5 当前设计 Token](#15-当前设计-token)
  - [1.6 一致性缺陷总览](#16-一致性缺陷总览)
- [第二部分：目标设计系统](#第二部分目标设计系统)
  - [2.1 设计理念](#21-设计理念)
  - [2.2 色彩体系](#22-色彩体系)
  - [2.3 排版层级](#23-排版层级)
  - [2.4 间距与圆角](#24-间距与圆角)
  - [2.5 阴影与层级](#25-阴影与层级)
  - [2.6 动画参数](#26-动画参数)
  - [2.7 设计 Token 应用指南](#27-设计-token-应用指南)
- [第三部分：布局架构](#第三部分布局架构)
  - [3.1 AppShell 顶层布局](#31-appshell-顶层布局)
  - [3.2 响应式策略](#32-响应式策略)
  - [3.3 弹窗系统](#33-弹窗系统)
  - [3.4 Z-Index 层级规范](#34-z-index-层级规范)
- [第四部分：组件规范](#第四部分组件规范)
  - [4.1 组件设计原则](#41-组件设计原则)
  - [4.2 Button](#42-button)
  - [4.3 Input / Textarea](#43-input--textarea)
  - [4.4 Select](#44-select)
  - [4.5 Toggle](#45-toggle)
  - [4.6 Checkbox / Radio](#46-checkbox--radio)
  - [4.7 Badge](#47-badge)
  - [4.8 Modal](#48-modal)
  - [4.9 Sheet](#49-sheet)
  - [4.10 Spinner](#410-spinner)
  - [4.11 EmptyState](#411-emptystate)
  - [4.12 Toast](#412-toast)
  - [4.13 Tooltip](#413-tooltip)
  - [4.14 DropdownMenu](#414-dropdownmenu)
  - [4.15 Tabs](#415-tabs)
- [第五部分：迁移方案](#第五部分迁移方案)
  - [5.1 组件迁移对照表](#51-组件迁移对照表)
  - [5.2 实施步骤](#52-实施步骤)
  - [5.3 目录结构规划](#53-目录结构规划)
- [附录](#附录)
  - [A. 文档维护约定](#a-文档维护约定)
  - [B. 术语表](#b-术语表)

---

# 第一部分：现状分析

## 1.1 项目概览

**寰宇沙盘**是一个基于 AI 大语言模型的文字武侠 RPG 前端项目。用户通过自然语言与 AI 互动，AI 作为"游戏主持人"实时生成剧情、管理世界状态。项目为纯浏览器端 SPA，通过 IndexedDB 持久化。

当前 UI 整体呈现**武侠主题风格**：金色双重边框、墨水黑底、角落纹饰、走马灯信息条。现在需要从现有项目中抽取出**不依赖武侠主题的通用 UI 基础设施**，风格转向极简现代暗色系。

## 1.2 技术栈

| 层面 | 技术 |
|------|------|
| 框架 | React 19.2.4（函数组件 + Hooks） |
| 语言 | TypeScript 5.8 |
| 构建 | Vite 6.2 |
| 样式 | Tailwind CSS 3.4 + 自定义 CSS 变量 |
| 状态 | 自定义 Hook (`useGame`) + React 状态 |
| 持久化 | IndexedDB (`WuxiaGameDB`) |
| 视图路由 | `state.view` 切换 (`'home' | 'new_game' | 'game'`) |
| 入口 | `index.html` → `index.tsx` → `App.tsx` |

## 1.3 当前 UI 架构

### 视图结构

```
state.view = 'home'    →  LandingPage (首页)
state.view = 'new_game' →  NewGameWizard / MobileNewGameWizard
state.view = 'game'    →  三栏游戏界面 + 弹窗层
```

### 桌面端三栏布局 (≥768px)

```
┌─────────────────────────────────────────────────────────────────┐
│  TopBar (h:58px) — 天气 | 日期/时间/地点(居中牌匾) | 节日/历程  │
├──────────────┬───────────────────────────────┬──────────────────┤
│ LeftPanel    │      Chat Area (flex-1)        │   RightPanel     │
│ w:14.28%     │  ┌─────────────────────────┐  │   w:14.28%       │
│              │  │ ChatList (滚动)          │  │                  │
│ · 角色姓名   │  │ TurnItem × N            │  │ · 功能菜单(15项) │
│ · 头像       │  └─────────────────────────┘  │   战斗/装备/背包  │
│ · 精力/血量  │  ┌─────────────────────────┐  │   世界/地图/门派  │
│ · BUFF       │  │ InputArea (文本+选项)    │  │   任务/约定/剧情  │
│ · 装备列表   │  └─────────────────────────┘  │   记忆/图册/设置  │
├──────────────┴───────────────────────────────┴──────────────────┤
│ 走马灯 (h:37px) — [世界大事滚动条]              [V0.0.1]       │
└─────────────────────────────────────────────────────────────────┘
│              全局金边双线边框装饰 (fixed, z-100)                 │
```

### 移动端布局 (<768px)

```
┌──────────────────────────────────────────┐
│  TopBar (h:48px) — 切换式天气/环境 | 日期/时间+地点 | 历程/节日 │
├──────────────────────────────────────────┤
│  Chat Area (全宽)                         │
│  ┌────────────────────────────────────┐  │
│  │ ChatList + InputArea              │  │
│  └────────────────────────────────────┘  │
├──────────────────────────────────────────┤
│  走马灯 (h:32px)                          │
├──────────────────────────────────────────┤
│  MobileQuickMenu — 6-7列底部菜单 + "更多"展开  │
└──────────────────────────────────────────┘

功能面板：以全屏弹窗覆盖显示，再次点击关闭
```

### 弹窗架构

- 使用 `React.lazy` + `<Suspense>` 懒加载，"卷轴展开中…"占位
- 进入游戏视图后通过 `requestIdleCallback` 按 160ms 间隔预加载
- 16 对 Desktop/Mobile 双端组件（部分模块仅桌面端或已禁用）

### 当前 Z-Index 分布（混乱）

```
z-0   : 聊天正文背景
z-10  : 聊天内容、面板
z-20  : 侧栏
z-30  : 覆盖按钮
z-40  : 顶部导航
z-50  : 走马灯、噪点
z-70  : Toast
z-100 : 全局金边
z-260 : 弹窗占位
z-400 : 确认弹窗
```

问题：层级跳跃过大（z-100 到 z-260），缺少语义化命名。

## 1.4 当前组件清单

### 布局组件 (6)

| 组件 | 文件 | 状态 |
|------|------|------|
| App | `App.tsx` | ~1656行，视图路由 + 全局状态桥接 + 弹窗调度 |
| TopBar | `layout/TopBar.tsx` | 桌面 hover→DetailCard / 移动长按切换 |
| LeftPanel | `layout/LeftPanel.tsx` | 角色信息 + 血条 + BUFF + 装备 |
| RightPanel | `layout/RightPanel.tsx` | 15项功能菜单 + 音乐 + 系统操作 |
| MobileQuickMenu | `layout/MobileQuickMenu.tsx` | 6-7列主菜单 + "更多"展开 4列网格 |
| LandingPage | `layout/LandingPage.tsx` | 首页入口 + 标题 + 菜单按钮 |

### UI 基础组件 (8)

| 组件 | 现有特性 | 武侠依赖 |
|------|---------|---------|
| GameButton | skewX倾斜 + 装饰方块 + 3变体 | 高度依赖 wuxia-gold/cyan/red |
| ToggleSwitch | 开关动画 + disabled | 颜色硬编码 wuxia-gold |
| InlineSelect | 下拉选择 + 搜索过滤 | wuxia-gold/35 边框 |
| InAppConfirmModal | 居中确认 + danger模式 | wuxia-gold/30 边框 |
| BookLoader | 翻书动画 + 脉冲文字 | 无 |
| Icons | 31个武侠风SVG | 无(但图标风格为武侠) |
| OrnateBorder | 四角金弧 + 云纹 | 完全武侠装饰 |
| rarityStyles | 6级稀有度颜色映射 | 无(游戏逻辑) |

### 功能弹窗 (30+)

Battle, Equipment, Inventory, Team, Social, Kungfu, World, Map, Sect, Task, Agreement, Story, HeroinePlan, Memory, Character, Settings(24标签页), ImageManager, WorldbookManager, NovelDecompositionWorkbench, PromptManager, SaveLoad, MusicPlayer, NewGameWizard

每个功能模块 Desktop + Mobile 双端，共约 60+ 弹窗组件文件。

## 1.5 当前设计 Token

### 武侠色 (RGB通道，硬编码)

```
--c-ink-black:    14 13 11    (#0E0D0B)
--c-ink-gray:     26 26 26    (#1A1A1A)
--c-wuxia-gold:  230 200 110   (#E6C86E)
--c-wuxia-gold-dark: 138 114 54 (#8A7236)
--c-wuxia-cyan:    68 170 170  (#44AAAA)
--c-wuxia-red:    163 24 24    (#A31818)
--c-paper-white: 230 230 230   (#E6E6E6)
```

### 极简色 (已有但未全面使用)

```css
:root {
  --color-bg-primary:     255 255 255;
  --color-bg-secondary:   245 245 245;
  --color-text-primary:    10  10  10;
  --color-text-secondary: 102 102 102;
  --color-border:         212 212 212;
  --color-accent:          59 130 246;
}
:root.dark {
  --color-bg-primary:      10  10  10;
  --color-bg-secondary:    17  17  17;
  --color-text-primary:   229 229 229;
  --color-text-secondary: 160 160 160;
  --color-border:          51  51  51;
  --color-accent:          59 130 246;
}
```

### 排版 (三层体系)

- **Tailwind 字体族**：`font-serif` / `font-sans` / `font-mono`
- **区域文字样式**（visualSettings.ts）：8 个区域的字体/颜色/大小/行高可用户自定义
- **UI 文字令牌**（visualSettings.ts）：8 个通用令牌，输出为 `--ui-*-font-family` 等 CSS 变量

### 动画

```
animate-fadeIn (0.3s)    animate-slide-in (0.3s)
animate-pulse            animate-wuxia-flow (进度条流光, 3s)
animate-wuxia-music-disc-rotation (CD旋转, 6s)
animate-cd-edge-flow (CD边缘, 4s)
animate-marquee-linear (走马灯, 可变)
```

## 1.6 一致性缺陷总览

| 严重度 | 问题 | 影响范围 |
|--------|------|---------|
| **P0** | 颜色硬编码——`rgba(230,200,110,0.5)` 分散在各组件，未通过 CSS 变量引用 | 所有含武侠色的组件 |
| **P0** | 双重颜色体系——武侠色(硬编码RGB)和现代色(CSS变量)并存，实际仅武侠色被使用 | 全局 |
| **P0** | Dark mode 未穿透——`--c-wuxia-*` 无 `.dark` 变体 | 全局 |
| **P1** | 边框色不统一——混用 `wuxia-gold/30`、`gray-800`、`accent/20` | 弹窗、面板 |
| **P1** | 圆角不统一——弹窗混用 `rounded-xl` / `rounded-2xl` | 弹窗组件 |
| **P1** | 间距不统一——同类容器 padding 不一致 | Settings 面板 |
| **P2** | 字号系统分裂——部分用 Tailwind 类，部分用 visualSettings 动态计算 | LeftPanel, RightPanel |
| **P2** | UI 文字令牌未穿透——仅 GameButton、LandingPage 使用 `var(--ui-按钮-*)` | 大部分组件 |
| **P2** | 弹窗各自实现遮罩/关闭——缺少统一 Modal 容器 | 30+ 弹窗 |
| **P3** | z-index 跳跃——从 z-100 直接跳到 z-260 | 全局层级 |
| **P3** | 移动端适配不完整——5 个模块缺 Mobile 版本 | Equipment, SaveLoad 等 |

---

# 第二部分：目标设计系统

## 2.1 设计理念

**极简现代 · 暗色优先 · 主题无关 · 线性阴影**

- 所有颜色通过 `--ui-*` CSS 变量驱动，组件内不出现硬编码色值
- 默认暗色，通过 `.light` 类切换到亮色
- 无装饰性元素（去角纹、去金边、去倾斜变换）
- 阴影仅用于表达层级，不用于装饰
- 组件 API 与原生 HTML 属性命名一致

## 2.2 色彩体系

采用 Slate + Neutral 双灰阶 + 品牌色三层结构。

```css
/* ===== theme.css ===== */

:root {
  /* 表面色 */
  --ui-bg-base:         12 12 13;      /* 最深底 */
  --ui-bg-elevated:     22 22 24;      /* 悬浮面板/卡片 */
  --ui-bg-overlay:        0  0  0;     /* 遮罩背景 */

  /* 边框 */
  --ui-border-default:  40 40 44;      /* 默认边框 */
  --ui-border-subtle:   30 30 34;      /* 弱边框 */
  --ui-border-strong:   60 60 66;      /* 强边框 */

  /* 文字 */
  --ui-text-primary:   238 238 240;    /* #EEE */
  --ui-text-secondary: 160 160 170;    /* #A0A0AA */
  --ui-text-tertiary:  100 100 108;    /* 禁用/占位 */
  --ui-text-inverse:    12  12  13;    /* 浅底深字 */

  /* 品牌色 */
  --ui-accent:          99 130 246;    /* 蓝 #6382F6 */
  --ui-accent-hover:   129 155 255;
  --ui-accent-muted:    99 130 246 / 0.15;

  /* 语义色 */
  --ui-success:  74 222 128;           /* 绿 */
  --ui-warning: 250 204  21;           /* 黄 */
  --ui-danger:  248 113 113;           /* 红 */
  --ui-info:     96 180 250;           /* 蓝 */
}

/* 亮色覆盖 */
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
}
```

**Tailwind 映射** (追加到 `tailwind.config.cjs`)：

```js
colors: {
  'ui-base':          'rgb(var(--ui-bg-base) / <alpha-value>)',
  'ui-elevated':      'rgb(var(--ui-bg-elevated) / <alpha-value>)',
  'ui-overlay':       'rgb(var(--ui-bg-overlay) / <alpha-value>)',
  'ui-border':        'rgb(var(--ui-border-default) / <alpha-value>)',
  'ui-border-light':  'rgb(var(--ui-border-subtle) / <alpha-value>)',
  'ui-border-strong': 'rgb(var(--ui-border-strong) / <alpha-value>)',
  'ui-text':          'rgb(var(--ui-text-primary) / <alpha-value>)',
  'ui-text-secondary':'rgb(var(--ui-text-secondary) / <alpha-value>)',
  'ui-text-muted':    'rgb(var(--ui-text-tertiary) / <alpha-value>)',
  'ui-accent':        'rgb(var(--ui-accent) / <alpha-value>)',
}
```

## 2.3 排版层级

弃用 `visualSettings.ts` 的动态字号缩放系统，改为标准 Tailwind 类。

```
层级         Tailwind类                      用途
─────────────────────────────────────────────────────
Heading 1    text-2xl font-semibold (24/600)  页面标题
Heading 2    text-lg font-semibold  (18/600)  区块标题
Heading 3    text-base font-semibold (15/600) 子标题
Body         text-sm               (14/400)   正文
Body Small   text-sm text-ui-text-secondary    辅助说明
Caption      text-xs text-ui-text-muted        标签/注释
Code         font-mono text-sm                 代码/等宽
```

字体族通过 CSS 变量：
```css
--ui-font-sans: "Inter", "Noto Sans SC", system-ui, sans-serif;
--ui-font-mono: "JetBrains Mono", "Fira Code", ui-monospace, monospace;
```

## 2.4 间距与圆角

全部通过 Tailwind 类使用，不自定义 CSS。

**间距阶梯** (Tailwind 默认)：
```
4px(1) → 8px(2) → 12px(3) → 16px(4) → 20px(5) → 24px(6) → 32px(8) → 40px(10)
```

**圆角阶梯** (Tailwind 默认)：
```
rounded-sm(2px)  → 单元格、小标签
rounded-md(6px)  → 输入框、按钮
rounded-lg(8px)  → 卡片、面板
rounded-xl(12px) → 弹窗
rounded-2xl(16px)→ 大容器
rounded-full     → 圆形元素
```

**约定**：
- 弹窗统一 `rounded-xl`
- 面板/卡片统一 `rounded-lg`
- 输入/按钮统一 `rounded-lg`

## 2.5 阴影与层级

```css
/* CSS 变量定义 */
--ui-shadow-sm:  0 1px 2px 0 rgb(0 0 0 / 0.3);       /* 卡片悬浮 */
--ui-shadow-md:  0 4px 6px -1px rgb(0 0 0 / 0.4);    /* 下拉面板 */
--ui-shadow-lg:  0 10px 15px -3px rgb(0 0 0 / 0.5);  /* 弹窗 */
--ui-shadow-xl:  0 20px 40px -5px rgb(0 0 0 / 0.6);  /* 顶层弹窗 */

/* Tailwind 映射 */
box-shadow: var(--ui-shadow-md);  /* 或 shadow-md 类覆盖为自定义值 */
```

## 2.6 动画参数

```css
--ui-duration-fast:   150ms;   /* 微交互：hover、toggle */
--ui-duration-normal: 200ms;   /* 过渡：展开、切换 */
--ui-duration-slow:   300ms;   /* 进出场：弹窗、Sheet */
--ui-easing-default:  cubic-bezier(0.4, 0, 0.2, 1);  /* ease-in-out */
```

保留的 Tailwind 动画类：`animate-fadeIn`(0.3s)、`animate-pulse`
删除的武侠动画：`animate-wuxia-flow`、`animate-wuxia-music-disc-rotation`、`animate-cd-edge-flow`、`animate-marquee-linear`

## 2.7 设计 Token 应用指南

**核心原则**：所有 UI 组件通过 CSS 变量 `--ui-*` 或 Tailwind `ui-*` 类获取颜色，绝不硬编码色值。

**正确示例**：

```tsx
// ✅ 通过 Tailwind ui-* 类
<div className="bg-ui-base text-ui-text border-ui-border">
  内容
</div>

// ✅ 通过 CSS 变量（在 style 或自定义 CSS 中）
<div style={{ color: 'rgb(var(--ui-text-primary))' }}>
  内容
</div>

// ✅ 语义色
<Badge variant="danger">错误</Badge>
```

**错误示例**：

```tsx
// ❌ 硬编码色值
<div className="bg-[#0E0D0B] text-[#E6C86E]">

// ❌ 旧武侠色
<div className="bg-wuxia-gold text-ink-black">

// ❌ 直接使用 Tailwind gray 色阶（应用层）
<div className="bg-gray-900 text-gray-100">
// 注：仅 ui/ 内部工具函数可用 gray 做底层计算
```

**暗色模式适配**：

```tsx
// 自动切换：颜色变量在 :root 和 :root.light 中定义
// 切换方式：在 <html> 上添加/移除 'light' class
function toggleTheme() {
  document.documentElement.classList.toggle('light');
}

// 组件内无需关心当前主题，颜色自动响应
<div className="bg-ui-base text-ui-text">自动适配暗/亮</div>
```

**强制亮/暗**（极少数场景需要）：

```tsx
// 始终暗色（如代码块、图片预览）
<div className="bg-ui-base text-ui-text dark">
  {/* dark 类覆盖 .light 下的变量 */}
</div>

// 始终亮色
<div className="bg-ui-base text-ui-text light">
</div>
```

**渐变与半透明**：

```tsx
// 通过 Tailwind 的 <alpha-value> 语法
<div className="bg-ui-accent/20 border-ui-border/50">
  半透明背景与边框
</div>

// CSS 变量也支持直接使用
<div style={{
  background: 'rgb(var(--ui-accent) / 0.15)',
  borderColor: 'rgb(var(--ui-border-default) / 0.5)',
}}>
</div>
```

**语义色使用约定**：

| 语义色 | 使用场景 | 示例 |
|--------|---------|------|
| `--ui-success` | 操作成功、达成目标 | 保存成功 Toast、战斗胜利 |
| `--ui-warning` | 需注意、待处理 | 灵力不足、配置警告 |
| `--ui-danger` | 危险操作、错误 | 删除确认、致命伤害 |
| `--ui-info` | 中性信息提示 | 系统通知、版本更新 |

**迁移检查清单**（用于代码审查）：

1. 文件中无 `#` 开头的硬编码颜色（如 `#E6C86E`、`#0E0D0B`）
2. 文件中无 `rgb(` / `rgba(` 直接色值（CSS 变量引用除外）
3. 文件中无 `wuxia-`、`ink-`、`--c-` 前缀的旧颜色
4. 颜色过渡动画使用 CSS 变量（`transition-colors duration-200`）
5. 暗色模式下颜色正确（审查时切换 light 类验证）

---

# 第三部分：布局架构

## 3.1 AppShell 顶层布局

`<AppShell>` 是统一的页面壳层，接受 5 个插槽，自动处理桌面/移动端布局差异。

```tsx
interface AppShellProps {
  /** 顶部导航栏，桌面 h-13 移动 h-12 */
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
}
```

**桌面端渲染** (`≥768px`)：

```
┌──────────────────────────────────────────────┐
│  header  (h-13, border-b, sticky)            │
├────────┬─────────────────────┬───────────────┤
│sidebar │   main (flex-1)     │    aside      │
│w-55    │   overflow-y-auto   │    w-55       │
│border-r│   min-w-0           │    border-l   │
├────────┴─────────────────────┴───────────────┤
│  footer (hidden md:flex, h-10, 可选)          │
└──────────────────────────────────────────────┘
```

**移动端渲染** (`<768px`)：

```
┌──────────────────────────┐
│  header  (h-12)          │
├──────────────────────────┤
│                          │
│   main (flex-1, 全宽)    │
│                          │
├──────────────────────────┤
│  footer (h-14, border-t)  │  ← 底部标签栏
└──────────────────────────┘

sidebar → <Sheet side="left">
aside   → <Sheet side="right">
```

**实现骨架**：

```tsx
const AppShell: React.FC<AppShellProps> = ({
  header, sidebar, aside, footer, children,
  sidebarOpen, asideOpen, onSidebarToggle, onAsideToggle
}) => (
  <div className="h-screen w-screen flex flex-col overflow-hidden bg-ui-base text-ui-text">

    {header && (
      <header className="shrink-0 h-12 md:h-[52px] border-b border-ui-border
                         bg-ui-elevated/80 backdrop-blur-md z-30 flex items-center px-4">
        {header}
      </header>
    )}

    <div className="flex-1 flex min-h-0">
      {sidebar && (
        <>
          <aside className="hidden md:flex w-[220px] shrink-0 border-r border-ui-border
                             bg-ui-base/60 flex-col overflow-y-auto">
            {sidebar}
          </aside>
          {sidebarOpen && (
            <Sheet side="left" onClose={onSidebarToggle!}>{sidebar}</Sheet>
          )}
        </>
      )}

      <main className="flex-1 min-w-0 overflow-y-auto">
        {children}
      </main>

      {aside && (
        <>
          <aside className="hidden md:flex w-[220px] shrink-0 border-l border-ui-border
                             bg-ui-base/60 flex-col overflow-y-auto">
            {aside}
          </aside>
          {asideOpen && (
            <Sheet side="right" onClose={onAsideToggle!}>{aside}</Sheet>
          )}
        </>
      )}
    </div>

    {footer && (
      <footer className="shrink-0 h-14 border-t border-ui-border
                         bg-ui-elevated/90 backdrop-blur-md md:hidden
                         pb-[env(safe-area-inset-bottom)]">
        {footer}
      </footer>
    )}
  </div>
);
```

## 3.2 响应式策略

**单一断点**：768px (`md:`)

```typescript
// hooks/useMediaQuery.ts
function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(query).matches : false
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const handler = (e: MediaQueryListEvent) => setMatches(e.matches);
    mq.addEventListener('change', handler);
    setMatches(mq.matches);
    return () => mq.removeEventListener('change', handler);
  }, [query]);
  return matches;
}

// 使用
const isMobile = useMediaQuery('(max-width: 767px)');
```

**组件适配模式**：不再为每个功能维护 Desktop + Mobile 两份代码，而是在单一组件内通过条件渲染处理：

```tsx
// 模式 A：CSS 响应式（推荐）
<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
  {items.map(item => <Card key={item.id} {...item} />)}
</div>

// 模式 B：组件内条件渲染（布局差异大时）
{isMobile ? <CompactView /> : <FullView />}

// 模式 C：Sheet 包裹（侧栏/面板）
<SheetOrPanel isMobile={isMobile} open={open} onClose={...}>
  <PanelContent />
</SheetOrPanel>
```

## 3.3 弹窗系统

统一弹窗容器 `<Modal>`，替代当前每个弹窗自行管理遮罩+关闭的状态。

```tsx
interface ModalProps {
  open: boolean;
  onClose: () => void;
  /** 'dialog': 居中弹窗 | 'sheet': 侧出面板(仅移动端) | 'alert': 确认对话框 */
  variant?: 'dialog' | 'sheet' | 'alert';
  /** 'sm':384px | 'md':512px | 'lg':672px | 'xl':864px | 'full':全屏 */
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  title?: string;
  /** 底部操作区 */
  footer?: React.ReactNode;
  children: React.ReactNode;
}
```

**状态**：open(false → 不渲染) / 进场(animate-fadeIn) / 退场(onClose回调) / 点击遮罩关闭 / Esc关闭

**使用示例**：

```tsx
<Modal
  open={showSettings}
  onClose={() => setShowSettings(false)}
  size="lg"
  title="设置"
  footer={<Button onClick={save}>保存</Button>}
>
  <SettingsPanel />
</Modal>
```

## 3.4 Z-Index 层级规范

```
层级  语义             Tailwind类     用途
──────────────────────────────────────────────
z-0    基底             -              主内容区默认
z-10   悬浮            z-10            Tooltip, Dropdown menu
z-20   固定头部        z-20            Sticky header
z-30   Sheet遮罩       z-30            Sheet backdrop
z-40   Sheet面板       z-40            Sheet panel + Modal backdrop
z-50   Modal面板       z-50            Dialog/Alert panel, Toast
```

所有弹窗使用 `<Modal>` 统一管理，不再出现自定义 z 值。

---

# 第四部分：组件规范

## 4.1 组件设计原则

每个组件实现时需满足：

- **颜色**：全部通过 `ui-*` CSS 变量或 Tailwind `ui-*` 类，零硬编码色值
- **透传**：支持 `className` 覆盖样式
- **状态反馈**：hover / active / focus-visible / disabled 均有视觉变化
- **焦点**：`focus-visible:ring-2 focus-visible:ring-ui-accent/50`
- **触控**：交互元素 ≥ 44×44px（移动端）
- **禁用**：`disabled` 时 `cursor-not-allowed opacity-50`
- **ref**：表单组件使用 `forwardRef`
- **Props**：命名与原生 HTML 一致（`disabled` 而非 `isDisabled`）
- **主题**：不含任何 `wuxia-*`、`ink-*` 或硬编码武侠色值

## 4.2 Button

```tsx
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  /** 左侧图标 */
  icon?: React.ReactNode;
}
```

**变体样式**：

| 状态 | primary | secondary | ghost | danger |
|------|---------|-----------|-------|--------|
| default | bg-ui-accent text-white | bg-ui-elevated border border-ui-border text-ui-text | 无背景 text-ui-text-secondary | bg-ui-danger/15 text-ui-danger border-ui-danger/30 |
| hover | brightness-110 | bg-ui-border-subtle | bg-ui-border-subtle text-ui-text | bg-ui-danger/25 |
| active | scale-[0.98] | scale-[0.98] | scale-[0.98] | scale-[0.98] |
| disabled | opacity-50 cursor-not-allowed | 同 | 同 | 同 |
| loading | spinner + 保持宽度 | 同 | 同 | 同 |
| focus | ring-2 ring-ui-accent/50 | 同 | 同 | ring-ui-danger/50 |

**尺寸**：
- `sm`：h-8 px-3 text-xs rounded-lg gap-1.5
- `md`：h-10 px-4 text-sm rounded-lg gap-2 *(默认)*
- `lg`：h-12 px-6 text-base rounded-lg gap-2.5

**使用示例**：

```tsx
<Button variant="primary" size="md" onClick={handleClick}>
  确认
</Button>

<Button variant="secondary" size="sm" loading icon={<SaveIcon />}>
  保存中...
</Button>

<Button variant="ghost" size="md" onClick={handleCancel}>
  取消
</Button>

<Button variant="danger" size="md" disabled>
  删除
</Button>
```

**与现有 GameButton 的关键差异**：
- 移除 `skewX(-12deg)` 倾斜变换
- 移除装饰性角落方块 `decoColor`
- 用 `ui-*` 颜色替换 `wuxia-gold/wuxia-cyan/wuxia-red`
- 新增 `ghost` 变体、`loading` 状态、`icon` 插槽

## 4.3 Input / Textarea

```tsx
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /** 左侧装饰 */
  leading?: React.ReactNode;
  /** 右侧装饰 */
  trailing?: React.ReactNode;
  /** 错误信息 */
  error?: string;
  /** 辅助提示 */
  hint?: string;
  label?: string;
}

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
  hint?: string;
  label?: string;
  /** 最小行数 */
  minRows?: number;
  /** 最大行数(超出滚动) */
  maxRows?: number;
}
```

**Input 状态**：

| 状态 | 视觉 |
|------|------|
| default | bg-ui-elevated border-ui-border text-ui-text placeholder:text-ui-text-muted |
| focus | border-ui-accent ring-2 ring-ui-accent/20 |
| error | border-ui-danger ring-2 ring-ui-danger/20 |
| disabled | opacity-50 cursor-not-allowed |

**尺寸**：h-10 px-3 text-sm rounded-lg (Input) / min-h-[80px] px-3 py-2 text-sm rounded-lg (Textarea)

```tsx
// 示例
<Input
  label="名称"
  placeholder="输入名称"
  value={name}
  onChange={e => setName(e.target.value)}
  error={nameError}
  hint="2-20个字符"
  leading={<SearchIcon className="w-4 h-4" />}
/>
```

## 4.4 Select

基于现有 `InlineSelect` 重构，去除 `wuxia-gold` 颜色依赖。

```tsx
interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  disabled?: boolean;
}

interface SelectProps<T extends string = string> {
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  disabled?: boolean;
  error?: string;
}
```

**状态**：default / open(展开下拉) / disabled / error / 空选项("暂无可选项")

```tsx
<Select
  value={model}
  options={[
    { value: 'gemini', label: 'Gemini' },
    { value: 'claude', label: 'Claude' },
    { value: 'openai', label: 'OpenAI', disabled: true },
  ]}
  onChange={setModel}
  placeholder="选择模型"
/>
```

**Select 状态表**：

| 状态 | 触发区视觉 | 下拉面板 | 交互 |
|------|-----------|---------|------|
| default | bg-ui-elevated border-ui-border text-ui-text | 隐藏 | 点击展开 |
| open | border-ui-accent ring-2 ring-ui-accent/20 | 显示，max-h-60 overflow-y-auto，bg-ui-elevated border-ui-border rounded-lg shadow-lg z-20 | 点击选项/外部关闭 |
| disabled | opacity-50 cursor-not-allowed | 不响应 | 不可交互 |
| error | border-ui-danger ring-2 ring-ui-danger/20 | 正常展开 | 同 open |
| empty | text-ui-text-muted 显示 placeholder | — | — |

**下拉面板细节**：

- 选项项：h-10 px-3 flex items-center text-sm rounded-md mx-1 my-0.5
- hover 态：`bg-ui-accent-muted`
- 选中态：`bg-ui-accent-muted text-ui-accent font-medium`
- disabled 态：`opacity-40 cursor-not-allowed`
- 键盘导航：↑↓ 移动高亮，Enter 确认，Esc 关闭
- 搜索过滤：顶部固定搜索框（与现有 InlineSelect 行为一致）

**尺寸**：
- 触发区高度：`h-10` (默认) / `h-8` (sm)
- 下拉面板宽度：与触发区对齐，最小 `w-48`

## 4.5 Toggle

基于现有 `ToggleSwitch` 重构。

```tsx
interface ToggleProps {
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  size?: 'sm' | 'md';
  label?: string;
}
```

**尺寸**：
- `sm`：h-5 w-9 → 适合表格行内
- `md`：h-6 w-11 → 默认，适合表单

**颜色**：off → `bg-ui-border-subtle` / on → `bg-ui-accent`

**Toggle 状态表**：

| 状态 | 轨道 (track) | 滑块 (thumb) | 标签 |
|------|-------------|-------------|------|
| off | bg-ui-border-subtle w-11 h-6 rounded-full | bg-white w-4 h-4 rounded-full shadow-sm，translate-x-1 | text-ui-text |
| on | bg-ui-accent | bg-white w-4 h-4 rounded-full shadow-sm，translate-x-6 | text-ui-text |
| disabled-off | opacity-50 cursor-not-allowed | 同上 | opacity-50 |
| disabled-on | opacity-50 cursor-not-allowed | 同上 | opacity-50 |
| focus-visible | ring-2 ring-ui-accent/50 ring-offset-2 ring-offset-ui-base | — | — |

**动画**：滑块 translate 过渡 `duration-200 ease-in-out`，轨道颜色过渡 `duration-150`

**使用示例**：

```tsx
<Toggle checked={enabled} onChange={setEnabled} label="自动存档" />
<Toggle checked={darkMode} onChange={setDarkMode} size="sm" disabled />
```

## 4.6 Checkbox / Radio

当前项目缺失，新增组件。

```tsx
interface CheckboxProps {
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  label?: string;
  indeterminate?: boolean;  // 半选态
}

interface RadioProps<T extends string = string> {
  value: T;
  selected: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  label?: string;
}
```

**Checkbox 状态表**：

| 状态 | 框 | 勾选标记 | 标签 |
|------|---|---------|------|
| unchecked | border-ui-border bg-ui-elevated rounded w-5 h-5 | 无 | text-ui-text |
| checked | bg-ui-accent border-ui-accent | ✓ (白色，12px) | text-ui-text |
| indeterminate | bg-ui-accent border-ui-accent | − (白色横线) | text-ui-text |
| disabled | opacity-50 cursor-not-allowed | 仅颜色减淡 | opacity-50 |
| focus-visible | ring-2 ring-ui-accent/50 ring-offset-2 | — | — |

**Checkbox 尺寸**：
- `md`：w-5 h-5 (默认，表单)
- `sm`：w-4 h-4 (表格行内)

**Radio 状态表**：

| 状态 | 外圈 | 内点 | 标签 |
|------|------|------|------|
| unselected | border-ui-border bg-ui-elevated rounded-full w-5 h-5 | 无 | text-ui-text |
| selected | border-ui-accent | bg-ui-accent w-2.5 h-2.5 rounded-full | text-ui-text |
| disabled | opacity-50 cursor-not-allowed | 仅颜色减淡 | opacity-50 |
| focus-visible | ring-2 ring-ui-accent/50 ring-offset-2 | — | — |

**使用示例**：

```tsx
<Checkbox
  checked={agreeToTerms}
  onChange={setAgreeToTerms}
  label="同意用户协议"
/>

<Checkbox
  checked={selectAll}
  indeterminate={someSelected && !allSelected}
  onChange={toggleSelectAll}
  label="全选"
/>

<div role="radiogroup" aria-label="模型选择">
  <Radio value="gemini" selected={model} onChange={setModel} label="Gemini" />
  <Radio value="claude" selected={model} onChange={setModel} label="Claude" />
  <Radio value="openai" selected={model} onChange={setModel} label="OpenAI" disabled />
</div>
```

## 4.7 Badge

替代各处散落的 `<span>` 拼凑标签。

```tsx
interface BadgeProps {
  variant?: 'default' | 'accent' | 'success' | 'warning' | 'danger' | 'info';
  size?: 'sm' | 'md';
  children: React.ReactNode;
}
```

```tsx
<Badge variant="success">已完成</Badge>
<Badge variant="danger" size="sm">3</Badge>
```

**Badge 状态表**：

| 变体 | 背景 | 文字 | 边框 | 用途 |
|------|------|------|------|------|
| default | bg-ui-border-subtle | text-ui-text-secondary | 无 | 通用标签 |
| accent | bg-ui-accent/15 | text-ui-accent | 无 | 品牌/关键标签 |
| success | bg-ui-success/15 | text-ui-success | 无 | 成功/已完成 |
| warning | bg-ui-warning/15 | text-ui-warning | 无 | 警告/待处理 |
| danger | bg-ui-danger/15 | text-ui-danger | 无 | 危险/错误 |
| info | bg-ui-info/15 | text-ui-info | 无 | 信息/提示 |

**尺寸**：
- `sm`：h-5 px-1.5 text-xs rounded font-medium → 表格行内、内联
- `md`：h-6 px-2 text-xs rounded-md font-medium → 卡片、面板 *(默认)*

**规则**：无 `outline` 变体（极简风不需要），仅实心浅色背景。

**徽标点变体**（用于状态指示）：
```tsx
// 特殊用法：仅圆点 + 文字
<span className="inline-flex items-center gap-1.5 text-xs text-ui-text-secondary">
  <span className="w-2 h-2 rounded-full bg-ui-success" />
  在线
</span>
```

## 4.8 Modal

见 [3.3 弹窗系统](#33-弹窗系统)。

**Alert 变体**（替代 InAppConfirmModal）：

```tsx
<Modal
  open={confirmOpen}
  onClose={() => setConfirmOpen(false)}
  variant="alert"
  title="确认删除"
  footer={
    <>
      <Button variant="ghost" onClick={onCancel}>取消</Button>
      <Button variant="danger" onClick={onConfirm}>删除</Button>
    </>
  }
>
  此操作不可撤销，确定要删除吗？
</Modal>
```

## 4.9 Sheet

移动端侧出面板，用于替代 sidebar/aside 的移动端展示。

```tsx
interface SheetProps {
  side: 'left' | 'right';
  onClose: () => void;
  children: React.ReactNode;
  /** 面板宽度，默认 85vw */
  width?: string;
}
```

**实现要点**：

```tsx
import { useEffect, useRef } from 'react';

export const Sheet: React.FC<SheetProps> = ({
  side, onClose, children, width = '85vw'
}) => {
  const panelRef = useRef<HTMLDivElement>(null);

  // Esc 关闭
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  // 锁定 body 滚动
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  return (
    <div className="fixed inset-0 z-40" role="dialog" aria-modal="true">
      {/* 遮罩 */}
      <div
        className="absolute inset-0 bg-ui-overlay/50 backdrop-blur-sm
                   animate-fadeIn"
        onClick={onClose}
      />

      {/* 面板 */}
      <div
        ref={panelRef}
        className={cn(
          'absolute top-0 bottom-0 bg-ui-base border-ui-border shadow-xl',
          'flex flex-col overflow-hidden',
          'animate-slide-in',
          side === 'left'
            ? 'left-0 border-r rounded-r-2xl'
            : 'right-0 border-l rounded-l-2xl'
        )}
        style={{ width, maxWidth: '24rem' }}
      >
        {children}
      </div>
    </div>
  );
};
```

**关键参数**：
- `fixed inset-0 z-40` — 覆盖全屏
- 遮罩：`bg-ui-overlay/50 backdrop-blur-sm`，点击关闭
- 面板：`w-[85vw] max-w-sm`，上到顶下到底
- 左侧：`left-0 border-r rounded-r-2xl`
- 右侧：`right-0 border-l rounded-l-2xl`
- 过渡：面板 `translateX` + 遮罩 `opacity`，动画时长 `300ms`
- 关闭方式：点击遮罩 / 按 Esc / 调用 `onClose`
- 打开时 `body` 滚动锁定
- `animate-fadeIn` 用于遮罩，`animate-slide-in` 用于面板

**与 `<Modal variant="sheet">` 的关系**：`<Modal variant="sheet">` 内部调用 `<Sheet>`，额外提供统一的状态管理层（`open` prop、`onClose` 回调、进出场动画编排）。如果仅需简单侧出面板，可直接使用 `<Sheet>`。

## 4.10 Spinner

```tsx
interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}
```

**实现**：

```tsx
import { cn } from '@/utils/cn';

const sizeMap = {
  sm: 'w-4 h-4 border-2',
  md: 'w-6 h-6 border-2',
  lg: 'w-8 h-8 border-[3px]',
} as const;

export const Spinner: React.FC<SpinnerProps> = ({
  size = 'md', className
}) => (
  <div
    role="status"
    aria-label="加载中"
    className={cn(
      'rounded-full border-ui-border-subtle',
      'border-t-ui-accent',
      'animate-spin',
      sizeMap[size],
      className
    )}
  >
    <span className="sr-only">加载中...</span>
  </div>
);
```

**使用模式**：

```tsx
// 独立使用
<Spinner size="lg" />

// 在按钮内
<Button loading>保存中</Button>

// 全页加载
<div className="flex items-center justify-center min-h-[200px]">
  <Spinner size="lg" />
</div>

// 内联（代替原有 BookLoader）
<Suspense fallback={<Spinner size="md" />}>
  <LazyComponent />
</Suspense>
```

**设计要点**：
- 使用 Tailwind 内置 `animate-spin`，不自定义 keyframes
- 轨道色：`border-ui-border-subtle`
- 高亮弧：`border-t-ui-accent`
- `role="status"` + `sr-only` 确保无障碍

## 4.11 EmptyState

统一空状态展示。

```tsx
interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  /** 操作按钮 */
  action?: React.ReactNode;
}
```

```tsx
<EmptyState
  icon={<InboxIcon />}
  title="暂无数据"
  description="创建第一条记录开始使用"
  action={<Button variant="primary" size="sm">新建</Button>}
/>
```

## 4.12 Toast

```tsx
// 通过 Context 提供
const { toast } = useToast();

toast.success('保存成功');
toast.error('操作失败', { title: '错误' });

// 或直接导入命令式方法
import { toast } from '@/ui/Toast';

interface ToastOptions {
  title?: string;
  duration?: number;  // 默认 3000ms
}
```

**位置**：右下角(桌面) / 顶部居中(移动)
**动画**：translateY + opacity fade，300ms
**行为**：自动消失 + 手动关闭按钮

**ToastProvider 实现**：

```tsx
// ToastProvider.tsx
import React, { createContext, useCallback, useContext, useState } from 'react';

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
    success: (msg: string, opts?: { title?: string; duration?: number }) => void;
    error: (msg: string, opts?: { title?: string; duration?: number }) => void;
    warning: (msg: string, opts?: { title?: string; duration?: number }) => void;
    info: (msg: string, opts?: { title?: string; duration?: number }) => void;
  };
}

const ToastContext = createContext<ToastContextValue | null>(null);

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const addToast = useCallback((
    type: ToastType, message: string,
    opts?: { title?: string; duration?: number }
  ) => {
    const id = crypto.randomUUID();
    const duration = opts?.duration ?? 3000;
    setToasts(prev => [...prev, { id, type, message, title: opts?.title, duration }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, duration);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const toast = {
    success: (msg: string, opts?: { title?: string; duration?: number }) => addToast('success', msg, opts),
    error: (msg: string, opts?: { title?: string; duration?: number }) => addToast('error', msg, opts),
    warning: (msg: string, opts?: { title?: string; duration?: number }) => addToast('warning', msg, opts),
    info: (msg: string, opts?: { title?: string; duration?: number }) => addToast('info', msg, opts),
  };

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      {/* Toast 渲染区 */}
      <div
        className="fixed bottom-4 right-4 md:bottom-6 md:right-6 z-50
                   flex flex-col-reverse gap-2 pointer-events-none"
        aria-live="polite"
        aria-label="通知"
      >
        {toasts.map(t => (
          <ToastItem key={t.id} {...t} onDismiss={() => removeToast(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
};
```

**Toast 单项**：

```tsx
const typeStyles: Record<ToastType, string> = {
  success: 'border-ui-success/30 bg-ui-success/10',
  error:   'border-ui-danger/30 bg-ui-danger/10',
  warning: 'border-ui-warning/30 bg-ui-warning/10',
  info:    'border-ui-info/30 bg-ui-info/10',
};

const iconMap: Record<ToastType, string> = {
  success: '✓', error: '✕', warning: '⚠', info: 'ℹ',
};

const ToastItem: React.FC<ToastItem & { onDismiss: () => void }> = ({
  type, message, title, onDismiss
}) => (
  <div
    className={cn(
      'pointer-events-auto flex items-start gap-3 w-80 max-w-[calc(100vw-2rem)]',
      'p-4 rounded-lg border shadow-lg backdrop-blur-sm',
      'animate-slide-in',
      typeStyles[type]
    )}
    role="alert"
  >
    <span className="text-sm mt-0.5 shrink-0">{iconMap[type]}</span>
    <div className="flex-1 min-w-0">
      {title && <p className="text-sm font-semibold text-ui-text">{title}</p>}
      <p className="text-sm text-ui-text-secondary">{message}</p>
    </div>
    <button
      onClick={onDismiss}
      className="shrink-0 text-ui-text-muted hover:text-ui-text p-0.5"
      aria-label="关闭"
    >
      ✕
    </button>
  </div>
);
```

**移动端适配**：

```
桌面端：fixed bottom-6 right-6, 从底部向上堆叠
移动端：fixed top-4 left-1/2 -translate-x-1/2, 从顶部向下堆叠
```

通过 Tailwind 响应式类实现：
```tsx
<div className={cn(
  'fixed z-50 flex flex-col-reverse gap-2',
  'bottom-4 right-4',           // 移动端默认右下
  'md:bottom-6 md:right-6',     // 桌面右下
)}>
```

**全局挂载**（`App.tsx` 根）：

```tsx
<ToastProvider>
  <AppShell ...>
    {/* 应用内容 */}
  </AppShell>
</ToastProvider>
```

---

## 4.13 Tooltip

悬浮提示组件，用于补充说明或显示快捷键。

```tsx
interface TooltipProps {
  content: React.ReactNode;
  /** 'top' | 'bottom' | 'left' | 'right' */
  side?: 'top' | 'bottom' | 'left' | 'right';
  /** 延迟显示，默认 500ms */
  delay?: number;
  children: React.ReactNode;
}
```

**实现**：

```tsx
export const Tooltip: React.FC<TooltipProps> = ({
  content, side = 'top', delay = 500, children
}) => {
  const [visible, setVisible] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  const show = () => {
    timerRef.current = setTimeout(() => setVisible(true), delay);
  };
  const hide = () => {
    clearTimeout(timerRef.current);
    setVisible(false);
  };

  const sideStyles: Record<string, string> = {
    top:    'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left:   'right-full top-1/2 -translate-y-1/2 mr-2',
    right:  'left-full top-1/2 -translate-y-1/2 ml-2',
  };

  return (
    <div className="relative inline-flex" onMouseEnter={show} onMouseLeave={hide}>
      {children}
      {visible && (
        <div
          className={cn(
            'absolute z-10 px-3 py-1.5 text-xs rounded-md',
            'bg-ui-elevated border border-ui-border shadow-lg',
            'text-ui-text-secondary whitespace-nowrap',
            'animate-fadeIn pointer-events-none',
            sideStyles[side]
          )}
          role="tooltip"
        >
          {content}
        </div>
      )}
    </div>
  );
};
```

**设计要点**：
- 500ms 延迟显示，避免快速划过时闪烁
- `pointer-events-none` 防止阻挡下层交互
- 单行文字，长内容需调用方截断
- 颜色：`bg-ui-elevated border-ui-border text-ui-text-secondary`

**使用示例**：

```tsx
<Tooltip content="Ctrl+S" side="bottom">
  <Button variant="ghost" size="sm">保存</Button>
</Tooltip>

<Tooltip content="剩余灵力不足" side="top">
  <Badge variant="warning">灵力不足</Badge>
</Tooltip>
```

## 4.14 DropdownMenu

下拉菜单组件，用于操作列表、选项组。

```tsx
interface DropdownMenuProps {
  /** 触发元素 */
  trigger: React.ReactNode;
  /** 'click' | 'hover'，默认 'click' */
  triggerMode?: 'click' | 'hover';
  /** 弹出侧，默认 'bottom'，空间不足时自动翻转 */
  side?: 'bottom' | 'top' | 'left' | 'right';
  align?: 'start' | 'center' | 'end';
  children: React.ReactNode;
}
```

**Menu Item 子组件**：

```tsx
interface DropdownMenuItemProps {
  onClick?: () => void;
  disabled?: boolean;
  /** 危险操作（红色文字） */
  danger?: boolean;
  icon?: React.ReactNode;
  /** 右侧快捷键文字 */
  shortcut?: string;
  children: React.ReactNode;
}

interface DropdownMenuSeparatorProps {} // 分割线
interface DropdownMenuLabelProps { children: React.ReactNode; } // 分组标题
```

**实现骨架**：

```tsx
export const DropdownMenu: React.FC<DropdownMenuProps> = ({
  trigger, triggerMode = 'click', side = 'bottom',
  align = 'start', children
}) => {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // 外部点击关闭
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

  // Esc 关闭
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open]);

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

  return (
    <div className="relative inline-flex" ref={menuRef}>
      <div
        onClick={triggerMode === 'click' ? () => setOpen(!open) : undefined}
        onMouseEnter={triggerMode === 'hover' ? () => setOpen(true) : undefined}
        onMouseLeave={triggerMode === 'hover' ? () => setOpen(false) : undefined}
        className="cursor-pointer"
      >
        {trigger}
      </div>
      {open && (
        <div
          className={cn(
            'absolute z-20 min-w-[180px] py-1 rounded-lg',
            'bg-ui-elevated border border-ui-border shadow-lg',
            'animate-fadeIn',
            sideStyles[side], alignStyles[align]
          )}
          role="menu"
          onClick={() => setOpen(false)}
        >
          {children}
        </div>
      )}
    </div>
  );
};
```

**MenuItem 实现**：

```tsx
export const DropdownMenuItem: React.FC<DropdownMenuItemProps> = ({
  onClick, disabled, danger, icon, shortcut, children
}) => (
  <button
    className={cn(
      'w-full flex items-center gap-2 px-3 py-2 text-sm text-left',
      'hover:bg-ui-accent-muted transition-colors duration-150',
      'disabled:opacity-50 disabled:cursor-not-allowed',
      danger
        ? 'text-ui-danger hover:bg-ui-danger/15'
        : 'text-ui-text'
    )}
    onClick={onClick}
    disabled={disabled}
    role="menuitem"
  >
    {icon && <span className="w-4 h-4 shrink-0 text-ui-text-secondary">{icon}</span>}
    <span className="flex-1">{children}</span>
    {shortcut && (
      <span className="text-xs text-ui-text-muted ml-4">{shortcut}</span>
    )}
  </button>
);

export const DropdownMenuSeparator: React.FC = () => (
  <div className="h-px bg-ui-border-subtle my-1" role="separator" />
);

export const DropdownMenuLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="px-3 py-2 text-xs font-semibold text-ui-text-muted uppercase tracking-wider">
    {children}
  </div>
);
```

**使用示例**：

```tsx
<DropdownMenu
  trigger={<Button variant="secondary" size="sm">操作 ▾</Button>}
  align="end"
>
  <DropdownMenuLabel>游戏操作</DropdownMenuLabel>
  <DropdownMenuItem onClick={saveGame} icon={<SaveIcon />} shortcut="Ctrl+S">
    保存游戏
  </DropdownMenuItem>
  <DropdownMenuItem onClick={loadGame} icon={<FolderIcon />} shortcut="Ctrl+O">
    读取存档
  </DropdownMenuItem>
  <DropdownMenuSeparator />
  <DropdownMenuLabel>危险操作</DropdownMenuLabel>
  <DropdownMenuItem onClick={deleteSave} danger icon={<TrashIcon />}>
    删除存档
  </DropdownMenuItem>
</DropdownMenu>
```

## 4.15 Tabs

标签页切换组件。

```tsx
interface Tab {
  id: string;
  label: string;
  disabled?: boolean;
  badge?: number;  // 徽标数字
}

interface TabsProps {
  tabs: Tab[];
  active: string;
  onChange: (id: string) => void;
  /** 'underline' | 'pills' */
  variant?: 'underline' | 'pills';
  size?: 'sm' | 'md';
}
```

**变体样式**：

| 状态 | underline | pills |
|------|-----------|-------|
| default | text-ui-text-secondary border-b-2 border-transparent | text-ui-text-secondary bg-transparent rounded-md |
| active | text-ui-text border-ui-accent font-medium | text-white bg-ui-accent rounded-md |
| hover (非active) | text-ui-text border-ui-border | bg-ui-border-subtle text-ui-text |
| disabled | opacity-50 cursor-not-allowed | 同 |
| focus-visible | ring-2 ring-ui-accent/50 | 同 |

**实现**：

```tsx
export const Tabs: React.FC<TabsProps> = ({
  tabs, active, onChange, variant = 'underline', size = 'md'
}) => {
  const variantStyles = {
    underline: {
      list: 'flex border-b border-ui-border gap-0',
      tab: (isActive: boolean) => cn(
        'px-4 py-2.5 text-sm font-medium transition-colors duration-200',
        'border-b-2 -mb-px',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent/50',
        isActive
          ? 'text-ui-text border-ui-accent'
          : 'text-ui-text-secondary border-transparent hover:text-ui-text hover:border-ui-border'
      ),
    },
    pills: {
      list: 'flex gap-1 p-1 bg-ui-border-subtle/50 rounded-lg',
      tab: (isActive: boolean) => cn(
        'px-3 py-1.5 text-sm font-medium rounded-md transition-all duration-200',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent/50',
        isActive
          ? 'bg-ui-accent text-white shadow-sm'
          : 'text-ui-text-secondary hover:text-ui-text hover:bg-ui-border-subtle'
      ),
    },
  };

  const styles = variantStyles[variant];

  return (
    <div className={styles.list} role="tablist">
      {tabs.map(tab => (
        <button
          key={tab.id}
          className={cn(
            styles.tab(tab.id === active),
            tab.disabled && 'opacity-50 cursor-not-allowed'
          )}
          onClick={() => !tab.disabled && onChange(tab.id)}
          role="tab"
          aria-selected={tab.id === active}
          disabled={tab.disabled}
        >
          {tab.label}
          {tab.badge != null && (
            <span className="ml-1.5 px-1.5 py-0.5 text-[10px] rounded-full
                           bg-ui-accent/15 text-ui-accent font-medium">
              {tab.badge > 99 ? '99+' : tab.badge}
            </span>
          )}
        </button>
      ))}
    </div>
  );
};
```

**使用示例**：

```tsx
// underline 变体（Settings 面板使用）
<Tabs
  tabs={[
    { id: 'api', label: 'API 设置' },
    { id: 'memory', label: '记忆设置', badge: 3 },
    { id: 'world', label: '世界设置' },
    { id: 'visual', label: '视觉', disabled: true },
  ]}
  active={activeTab}
  onChange={setActiveTab}
  variant="underline"
/>

// pills 变体（紧凑场景）
<Tabs
  tabs={[
    { id: 'all', label: '全部' },
    { id: 'equipped', label: '已装备' },
    { id: 'unequipped', label: '未装备' },
  ]}
  active={filter}
  onChange={setFilter}
  variant="pills"
  size="sm"
/>
```

---

# 第五部分：迁移方案

## 5.1 组件迁移对照表

| 现有组件 | 目标组件 | 复用度 | 改动要点 |
|---------|---------|--------|---------|
| App.tsx (布局部分) | AppShell | 重写 | 用 AppShell 替代硬编码三栏 |
| GameButton | Button | 重写 | 去 skewX、去装饰方块、改用 ui-* |
| ToggleSwitch | Toggle | **高** | 仅替换颜色类名，结构不变 |
| InlineSelect | Select | **高** | 替换 `wuxia-gold` → `ui-accent` |
| InAppConfirmModal | Modal(variant=alert) | 重写 | 用 Modal 统一容器 |
| BookLoader | Spinner | 可保留 | 作为可选加载动画 |
| Icons | 保留 | 不变 | SVG 内容无武侠依赖 |
| OrnateBorder | 删除 | 废弃 | 极简风不需要 |
| rarityStyles | 保留 | 不变 | 游戏逻辑，非 UI 框架 |
| 无(缺失) | Checkbox / Radio | **新增** | Settings 面板开关类、多选场景 |
| 无(缺失) | Badge | **新增** | 替代各处散落 `<span>` 拼凑标签 |
| 无(缺失) | Tooltip | **新增** | 悬浮说明、快捷键提示 |
| 无(缺失) | DropdownMenu | **新增** | 操作菜单、右键菜单替代方案 |
| 无(缺失) | Tabs | **新增** | Settings 面板 24 个标签页切换 |
| 无(缺失) | EmptyState | **新增** | 空列表、空搜索结果统一占位 |
| LeftPanel | 业务重构 | 中 | 颜色换 ui-*，保留布局 |
| RightPanel | 业务重构 | 中 | 颜色换 ui-*，保留布局 |
| TopBar | 业务重构 | 中 | 颜色换 ui-*，DetailCard 模式保留 |
| MobileQuickMenu | 业务重构 | 中 | 颜色换 ui-*，结构保留 |
| LandingPage | 业务重构 | 中 | 颜色换 ui-*，标题去 clip-text |
| 各弹窗组件(30+) | Modal + 内容 | 中 | 统一 Modal 容器，内部内容逐一适配 |
| 移动端弹窗(16) | Sheet + 内容 | 中 | 统一 Sheet 容器 |

## 5.2 实施步骤

```
Phase 1: 基础设施 (不破坏现有功能)
  ├── 创建 /ui/ 目录结构
  ├── 添加 theme.css ( --ui-* 变量 )
  ├── 升级 tailwind.config.cjs ( ui-* 颜色映射 )
  ├── 实现 Spinner、EmptyState、Badge
  ├── 实现 Button（与 GameButton 并行存在）
  └── 实现 Tooltip（低耦合，可先行）

Phase 2: 表单组件
  ├── 实现 Input、Textarea
  ├── 重构 InlineSelect → Select（保留旧文件）
  ├── 重构 ToggleSwitch → Toggle（保留旧文件）
  └── 实现 Checkbox、Radio

Phase 3: 容器组件
  ├── 实现 Modal (dialog + alert 变体)
  ├── 实现 Sheet
  ├── 实现 Toast 系统 + ToastProvider
  ├── 实现 DropdownMenu
  ├── 实现 Tabs
  └── 实现 AppShell

Phase 4: 游戏 UI 迁移（逐个模块）
  ├── 替换 App.tsx 布局为 AppShell
  ├── 替换 GameButton → Button
  ├── 逐个弹窗替换为 Modal + 内容
  ├── 替换 LeftPanel/RightPanel/TopBar 颜色
  ├── 替换 MobileQuickMenu 颜色
  └── 替换 LandingPage 颜色
```

## 5.3 目录结构规划

```
src/
├── ui/                      ← 新增：通用UI框架
│   ├── theme.css            # CSS变量定义
│   ├── index.ts             # 统一导出
│   ├── AppShell.tsx         # 顶层布局
│   ├── Modal.tsx            # 弹窗容器
│   ├── Sheet.tsx            # 移动端侧面板
│   ├── Button.tsx
│   ├── Input.tsx
│   ├── Textarea.tsx
│   ├── Select.tsx
│   ├── Toggle.tsx
│   ├── Checkbox.tsx
│   ├── Radio.tsx
│   ├── Badge.tsx
│   ├── Spinner.tsx
│   ├── EmptyState.tsx
│   ├── Toast.tsx
│   ├── ToastProvider.tsx
│   ├── Tooltip.tsx
│   ├── DropdownMenu.tsx
│   └── Tabs.tsx
│
├── components/              ← 现有：逐步迁移
│   ├── layout/              → 重构为使用AppShell + ui-*
│   ├── features/            → 弹窗改用Modal，内部用ui-*组件
│   └── ui/                  → 废弃，功能被src/ui/替代
│
├── hooks/                   ← 不变
├── services/                ← 不变
├── models/                  ← 不变
├── utils/                   ← 不变
├── styles/                  → root-theme.css被ui/theme.css替代
├── App.tsx                  → 重构为使用AppShell
└── index.tsx                ← 不变
```

单个组件文件结构（以 Button.tsx 为例，约 60 行）：

```tsx
import React from 'react';

interface ButtonProps { /* ... */ }

const variantStyles: Record<string, string> = { /* ... */ };
const sizeStyles: Record<string, string> = { /* ... */ };

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', loading, icon, className, children, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center font-medium transition-all duration-200',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-accent/50',
          'disabled:cursor-not-allowed disabled:opacity-50',
          variantStyles[variant],
          sizeStyles[size],
          className
        )}
        {...props}
      >
        {loading && <Spinner size="sm" />}
        {icon && !loading && <span>{icon}</span>}
        {children}
      </button>
    );
  }
);
```

---

# 附录

## A. 文档维护约定

- 本文档为项目 UI 层的唯一事实来源
- 组件 API 变更需同步更新本文档对应章节
- 新增组件需在第四部分追加规范
- 迁移进度需在第五部分标注状态

## B. 术语表

| 术语 | 含义 |
|------|------|
| AppShell | 顶层页面壳层布局组件，统一管理 header/sidebar/main/aside/footer |
| Sheet | 移动端从屏幕边缘滑出的覆盖面板 |
| Modal | 统称所有弹窗容器，包含 dialog/alert/sheet 三种变体 |
| Alert | Modal 的特殊变体，居中确认对话框 |
| Token | 设计变量（颜色、间距、字号等）的抽象命名 |
| ui-* | 新设计系统的 CSS 变量前缀 |
| wuxia-* / --c-wuxia-* | 旧武侠主题的 CSS 变量前缀，迁移后废弃 |
| Tooltip | 悬浮提示组件，用于补充说明或快捷键提示 |
| DropdownMenu | 下拉菜单组件，用于操作列表和选项组 |
| Tabs | 标签页切换组件，支持 underline 和 pills 两种变体 |
| Toast | 全局通知提示，支持 success/error/warning/info 四种类型 |

---

*本文档将随项目 UI 迭代持续更新。迁移进入 Phase 3 后补充实际使用示例截图。*
