# 寰宇沙盘 — 前端 UI 开发文档

> 版本：V0.0.1 | 生成日期：2026-05-02 | 维护：项目开启

---

## 目录

1. [设计系统](#1-设计系统)
2. [布局架构](#2-布局架构)
3. [响应式策略](#3-响应式策略)
4. [组件清单与状态文档](#4-组件清单与状态文档)
5. [交互模式与状态约定](#5-交互模式与状态约定)
6. [一致性修正路线图](#6-一致性修正路线图)

---

## 1. 设计系统

### 1.1 颜色令牌 (Design Tokens)

#### 1.1.1 武侠主题色 (RGB 通道格式)

所有武侠色以 `rgb(var(--c-xxx))` 形式使用，支持透明度 (`/ opacity`)。

| 令牌 | 色值 (RGB) | 色值 (HEX) | 用途 |
|------|-----------|-----------|------|
| `--c-ink-black` | 14 13 11 | #0E0D0B | 纯墨黑底、最深色背景 |
| `--c-ink-gray` | 26 26 26 | #1A1A1A | 深灰底、次级容器 |
| `--c-wuxia-gold` | 230 200 110 | #E6C86E | 主题金：标题、高亮、accent |
| `--c-wuxia-gold-dark` | 138 114 54 | #8A7236 | 暗金：次要金色、图标点缀 |
| `--c-wuxia-cyan` | 68 170 170 | #44AAAA | 青碧：信息/系统/BUFF/进度 |
| `--c-wuxia-red` | 163 24 24 | #A31818 | 朱砂红：危险/血量/强调/错误 |
| `--c-paper-white` | 230 230 230 | #E6E6E6 | 纸白：正文、可读性文字 |

#### 1.1.2 极简现代风颜色 (支持 Light/Dark 切换)

| 令牌 | Light 值 | Dark 值 | 用途 |
|------|----------|---------|------|
| `--color-bg-primary` | 255 255 255 | 10 10 10 | 主背景 |
| `--color-bg-secondary` | 245 245 245 | 17 17 17 | 次级背景 |
| `--color-text-primary` | 10 10 10 | 229 229 229 | 主文字色 |
| `--color-text-secondary` | 102 102 102 | 160 160 160 | 次级文字色 |
| `--color-border` | 212 212 212 | 51 51 51 | 边框色 |
| `--color-accent` | 59 130 246 | 59 130 246 | 强调色（蓝色） |

#### 1.1.3 Tailwind 自定义颜色类

```css
/* 武侠色：参考CSS变量 --c-xxx */
text-wuxia-gold   bg-wuxia-gold   border-wuxia-gold
text-wuxia-gold-dark
text-wuxia-cyan   bg-wuxia-cyan   border-wuxia-cyan
text-wuxia-red    bg-wuxia-red    border-wuxia-red
text-paper-white

/* 极简现代色：参考CSS变量 --color-xxx */
bg-primary-bg    bg-secondary-bg
text-primary-text text-secondary-text
border-border    text-accent
```

#### 1.1.4 《一致性隐患》

- **双重颜色体系冲突**：武侠色（硬编码RGB通道）和现代色（CSS变量）并存。目前实际 UI 几乎全部使用武侠色，现代色只在 `global.css` 的 `body` 上声明。大量组件用硬编码的 `#e6c86e` 而不是 `text-wuxia-gold`。
- **透明度用 opacity + rgb() 格式**：Tailwind 配置使用 `rgb(var(--c-xxx) / opacity)`，但组件中大量使用硬编码的 `rgba(230,200,110,0.5)` 形式——两种写法功能等价但维护时容易混淆。
- **Dark mode 未完整穿透**：`root-theme.css` 定义了 `.dark` 下的现代色变量，但武侠色变量（`--c-wuxia-*`）没有 dark 版本。实际深色模式下武侠色是写死的。
- **Hardcoded 色值散落**：`border-wuxia-gold/30`、`border-gray-800`、`bg-black/90` 在各处混用，缺乏统一亮度/透明度阶梯。

---

### 1.2 排版系统

#### 1.2.1 字体族

```css
/* Tailwind 配置 */
font-serif: "Noto Serif SC", SimSun, Songti SC, serif
font-sans:  "Noto Sans SC", Microsoft YaHei, sans-serif
font-mono:  ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace
```

#### 1.2.2 区域文字样式系统 (视觉设置可控)

项目通过 `visualSettings.ts` 实现了用户可自定义的字体系统，分为两个层级：

**区域文字样式** (`可用视觉区域` × 8) — 游戏 UI 各区域的文字样式：

| 区域 | 默认字体 | 默认颜色 | 默认字号 | 默认行高 |
|------|---------|---------|---------|---------|
| 聊天 | system-serif | #f3f4f6 | 16px | 1.6 |
| 旁白 | system-sans | #d1d5db | 16px | 1.9 |
| 角色对话 | system-sans | #111827 | 16px | 1.7 |
| 判定 | system-serif | #f5e7a1 | 15px | 1.5 |
| 顶部栏 | system-serif | #e6c86e | 14px | 1.3 |
| 左侧栏 | system-serif | #f3f4f6 | 13px | 1.45 |
| 右侧栏 | system-serif | #e6c86e | 13px | 1.45 |
| 角色档案 | system-serif | #f3f4f6 | 15px | 1.7 |

**UI 文字令牌** (`可用UI文字令牌` × 8) — 跨组件的通用文字令牌：

| 令牌 | 默认字体 | 默认颜色 | 默认字号 | 用途 |
|------|---------|---------|---------|------|
| 页面标题 | system-serif | #e6c86e | 28px | 首页大标题 |
| 分组标题 | system-serif | #f3f4f6 | 18px | 卡片标题 |
| 正文 | system-sans | #e5e7eb | 14px | 表单说明 |
| 辅助文本 | system-sans | #9ca3af | 12px | 次要注释 |
| 按钮 | system-sans | #f3f4f6 | 13px | 按钮文案 |
| 标签 | system-sans | #d1d5db | 11px | 标签/徽记 |
| 数字 | system-mono | #f5e7a1 | 13px | 数值/计数 |
| 等宽信息 | system-mono | #d1d5db | 12px | 调试/代码 |

**这些样式通过 `构建UI文字CSS变量(visualConfig)` 输出为 CSS 自定义属性**：
```css
--ui-页面标题-font-family
--ui-页面标题-font-size
--ui-页面标题-line-height
--ui-页面标题-color
--ui-页面标题-font-style
/* ... 每个 UI 令牌 × 5 属性 = 40 个 CSS 变量 */
```

#### 1.2.3 《一致性隐患》

- **CSS 变量穿透不完整**：仅 `GameButton`、`LandingPage` 部分使用 `var(--ui-按钮-*)` 变量，大部分组件未接入 UI 文字令牌系统，使用硬编码的 `text-sm`、`text-xs` 等 Tailwind 类。
- **字号基准不统一**：左侧栏 `FlatBar` 使用动态计算 `Math.max(10, Math.round(基础字号 * 0.77))` 但右侧栏 `MenuTile` 直接用 `text-[10px]`。
- **字体族未全量穿透**：`LeftPanel`、`TopBar` 使用 `构建区域文字样式()` 输出 inline style，但 `RightPanel`、`MobileQuickMenu` 等直接用 Tailwind 的 `font-sans` 类。

---

### 1.3 间距与圆角

项目未定义统一间距/圆角 Token，主要使用 Tailwind 内置值：

```css
/* 常用间距 */
p-2  p-3  p-4         /* 内边距 */
m-1  m-2  mb-3  mt-4  /* 外边距 */
gap-2  gap-3  space-y-2 space-y-3  /* flex/grid 间距 */

/* 常用圆角 */
rounded        (4px)
rounded-lg     (8px)   /* 容器/面板 */  
rounded-xl     (12px)  /* 弹窗 */
rounded-2xl    (16px)  /* 主框架/移动菜单 */
rounded-full   (999px) /* 按钮/CD唱片 */
```

**《一致性隐患》**：
- 弹窗外框混用 `rounded-xl` 和 `rounded-2xl`，如 `InAppConfirmModal` 用 `rounded-xl`，移动端菜单用 `rounded-2xl`。
- 同类容器在不同组件中使用了不同的 padding，如 Settings 面板和细节弹窗的间距不统一。

---

### 1.4 动画系统

| 动画名 | 定义 | 用途 |
|--------|------|------|
| `animate-fadeIn` | opacity 0→1, 0.3s | 弹窗、面板出现 |
| `animate-slide-in` | translateX(-20px)→0 + opacity, 0.3s | 选项菜单 |
| `animate-pulse` | Tailwind 内置脉冲 | 加载/更新状态指示 |
| `animate-wuxia-flow` | skewX + translateX, 3s | 进度条流光 |
| `animate-wuxia-music-disc-rotation` | rotate(0→360), 6s | CD 唱片旋转 |
| `animate-cd-edge-flow` | conic-gradient rotate, 4s | CD 边缘流光 |
| `animate-marquee-linear` | translateX(0→-50%), 可变时长 | 底部走马灯 |
| `animate-sweep` | 斜向扫光, 3s | 装饰扫光 |

**关键CSS动画类**（定义在 `global.css`）：
- `avatar-blob-bounce` — 头像背后光团漂移动画
- `wuxia-spin-only` — 纯旋转
- `wuxia-music-disc-rotation` — 唱片旋转

---

### 1.5 自定义 CSS 工具类

`global.css` 中定义的全局工具：

| 类名 | 用途 |
|------|------|
| `.vertical-text` | 竖排文字 (writing-mode: vertical-rl) |
| `.no-scrollbar` | 隐藏滚动条但保持滚动功能 |
| `.clip-trapezoid` | 梯形裁切 |
| `.clip-shard` | 碎片裁切 |
| `.clip-message-left` | 左侧消息气泡裁切 |
| `.clip-message-right` | 右侧消息气泡裁切 |
| `.avatar-container-card` | 头像容器（126×126px，光团背景） |
| `.animate-wuxia-flow` | 进度条流光 |
| `.bg-noise` | SVG 噪点叠加层 |

---

## 2. 布局架构

### 2.1 视图路由

项目使用 `state.view` 控制顶层视图切换（非 URL 路由）：

```
state.view: 'home' | 'new_game' | 'game'
```

### 2.2 桌面端布局 (≥768px / `md:`)

```
┌─────────────────────────────────────────────────────────────────┐
│  TopBar (h: 58px)                                               │
│  ┌──────┬──────────────────────────────────────┬──────┐        │
│  │ 天气  │             日期/时间/地点            │ 节日  │        │
│  │ 环境  │          [居中悬浮牌匾]              │ 历程  │        │
│  └──────┴──────────────────────────────────────┴──────┘        │
├─────────────────────────────────────────────────────────────────┤
│ ┌─────────────┬──────────────────────────┬─────────────┐       │
│ │ LeftPanel   │   Chat Area (flex-1)     │ RightPanel  │       │
│ │ w: 14.28%   │   ┌──────────────────┐   │ w: 14.28%   │       │
│ │             │   │  ChatList         │   │             │       │
│ │ · 角色姓名  │   │  (scroll)         │   │ · 功能菜单  │       │
│ │ · 头像     │   │                   │   │   战斗/装备  │       │
│ │ · 精力条   │   │                   │   │   背包/队伍  │       │
│ │ · 身躯血量  │   │                   │   │   世界/地图  │       │
│ │ · BUFF列表 │   │                   │   │   任务/约定  │       │
│ │ · 装备列表  │   │                   │   │   剧情/记忆  │       │
│ │             │   └──────────────────┘   │             │       │
│ │             │   ┌──────────────────┐   │             │       │
│ │             │   │  InputArea        │   │ · 系统操作  │       │
│ │             │   │  (文本输入+选项)   │   │   保存/读取  │       │
│ │             │   └──────────────────┘   │   设置      │       │
│ └─────────────┴──────────────────────────┴─────────────┘       │
├─────────────────────────────────────────────────────────────────┤
│  桌面走马灯 (h: 37px) [世界大事滚动条]       [V0.0.1]          │
└─────────────────────────────────────────────────────────────────┘
│                   全局金边双线边框装饰 (fixed, z-100)            │
```

**关键CSS**：
- 外部容器：`h-screen w-screen overflow-hidden flex flex-col p-3`
- 主框架：`flex-1 flex flex-col rounded-2xl overflow-hidden bg-primary-bg`
- 聊天区：`flex-1 flex flex-col min-w-0` (带背景图 + 渐变遮罩)
- 全局边框：`fixed inset-3 z-[100] border-4 border-double border-wuxia-gold/40 rounded-2xl`

**弹窗层级约定**：
```
z-0   : 聊天正文背景
z-10  : 聊天内容区、面板内容
z-20  : 侧栏面板
z-30  : 聊天区覆盖按钮
z-40  : 顶部导航栏
z-50  : 走马灯、背景噪点
z-70  : Toast 通知
z-100 : 全局金边装饰框
z-260 : 弹窗懒加载占位
z-400 : 确认弹窗
```

### 2.3 移动端布局 (<768px)

```
┌───────────────────────────────────────┐
│  TopBar (h: 48px)                    │
│  ┌──────────┬────────────┬──────────┐│
│  │ 天气/环境 │  日期/时间  │ 历程/节日 ││
│  │ (可切换)  │  + 地点牌   │ (可切换)  ││
│  └──────────┴────────────┴──────────┘│
├───────────────────────────────────────┤
│                                       │
│   Chat Area (全宽)                    │
│   ┌─────────────────────────────────┐ │
│   │  ChatList (全宽滚动)            │ │
│   └─────────────────────────────────┘ │
│   ┌─────────────────────────────────┐ │
│   │  InputArea                      │ │
│   └─────────────────────────────────┘ │
│                                       │
├───────────────────────────────────────┤
│  走马灯 (h: 32px) [世界大事]          │
├───────────────────────────────────────┤
│  MobileQuickMenu (底部菜单栏)         │
│  ┌───┬───┬───┬───┬───┬───┬───┐     │
│  │角色│战斗│装备│CD │背包│社交│更多│     │
│  └───┴───┴───┴───┴───┴───┴───┘     │
│  (可展开：全部功能 4列网格)            │
└───────────────────────────────────────┘
│                   全局金边双线边框装饰   │
```

**移动端弹窗**：所有功能面板以全屏或接近全屏的弹窗形式覆盖显示，通过 `activeMobileWindow` 状态管理当前激活的弹窗。再次点击相同菜单项关闭弹窗。

---

### 2.4 弹窗架构

所有桌面端弹窗均为 `React.lazy` 懒加载组件，包裹在 `<React.Suspense>` 中显示"卷轴展开中…"占位。

**弹窗打开模式**：
- **覆盖式**：`fixed inset-0 z-[260]` — 大部分弹窗（Settings, Character, Inventory 等）
- **居中确认**：`fixed inset-0 z-[400] flex items-center justify-center` — `InAppConfirmModal`

**弹窗预加载策略**：进入游戏视图后，通过 `requestIdleCallback` 按 160ms 间隔预加载常用弹窗组件，避免首开卡顿。

---

## 3. 响应式策略

### 3.1 断点定义

项目使用 Tailwind 默认断点，关键切换在 `md:` (768px)：

```
<md     : 移动端界面
≥md     : 桌面端界面
```

### 3.2 响应式检测

```typescript
// App.tsx 中
const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(max-width: 767px)').matches;
});

// 并通过 MediaQueryList.addEventListener 监听变化
```

### 3.3 移动端 vs 桌面端差异

| 功能 | 桌面端 | 移动端 |
|------|--------|--------|
| 侧栏 | LeftPanel (14.28%) + RightPanel (14.28%) 常驻 | 隐藏，功能通过底部快捷菜单访问 |
| 弹窗 | 居中悬浮覆盖 | 全屏/接近全屏覆盖 |
| 顶部栏 | 展开式 DetailCard (hover) | 切换式 + 长按展开 DetailCard |
| 走马灯 | 37px 高，完整双行 | 32px 高，单行 |
| 音乐 | RightPanel 内嵌 MusicPlayerUI | 独立 MobileMusicPlayer 抽屉 |
| 懒加载占位 | "卷轴展开中…" | "卷轴展开中…" (共用) |

### 3.4 适配模式

每个功能模块同时提供 Desktop 和 Mobile 两个组件，在 `App.tsx` 中按 `isMobile` 条件渲染：

```tsx
{isMobile ? (
    <MobileCharacter ... />
) : (
    <CharacterModal ... />
)}
```

**已有的双端组件对**（16 对）：

| 模块 | 桌面 | 移动 |
|------|------|------|
| NewGame | NewGameWizard | MobileNewGameWizard |
| Settings | SettingsModal | MobileSettingsModal |
| Character | CharacterModal | MobileCharacter |
| Inventory | InventoryModal | MobileInventoryModal |
| Social | SocialModal | MobileSocial |
| Team | TeamModal | MobileTeamModal |
| World | WorldModal | MobileWorldModal |
| Map | MapModal | MobileMapModal |
| Task | TaskModal | MobileTask |
| Agreement | AgreementModal | MobileAgreementModal |
| Story | StoryModal | MobileStory |
| HeroinePlan | HeroinePlanModal | MobileHeroinePlanModal |
| Memory | MemoryModal | MobileMemory |
| MemorySummary | MemorySummaryFlowModal | MemorySummaryFlowMobileModal |
| NpcMemorySummary | NpcMemorySummaryFlowModal | NpcMemorySummaryFlowMobileModal |
| ImageManager | ImageManagerModal | MobileImageManagerModal |
| Music | MusicPlayerUI (RightPanel) | MobileMusicPlayer |

**仅桌面端** (无移动适配)：EquipmentModal、SaveLoadModal、WorldbookManagerModal、NovelDecompositionWorkbenchModal、PromptManagerModal

**已注释/禁用**：Battle、Kungfu、Sect 的双端组件均禁用

---

## 4. 组件清单与状态文档

### 4.1 布局组件

#### 4.1.1 App.tsx
```
路径: /App.tsx
职责: 应用根组件，视图路由、全局状态桥接、弹窗调配
Props: 无（直接使用 useGame() Hook）
内部状态:
  - view: 'home' | 'new_game' | 'game'
  - isMobile: boolean
  - showCharacter, showImageManager, showWorldbookManager, ... (弹窗开关)
  - chatContentHidden: boolean (隐藏/显示聊天内容)
  - confirmState: {open, title, message, ...} (确认弹窗)
```

#### 4.1.2 TopBar
```
路径: /components/layout/TopBar.tsx
Props: 环境, 游戏初始时间, timeFormat, festivals, visualConfig
子组件: TopItem, DetailCard, Divider (均为文件内私有)
状态: expandedType ('weather'|'environment'|'festival'|null), mobileLeftMode, mobileRightMode
交互: hover→DetailCard展开(桌面) / click切换+longPress展开(移动)
```

#### 4.1.3 LeftPanel
```
路径: /components/layout/LeftPanel.tsx
Props: 角色, onOpenCharacter, onUploadAvatar, visualConfig, gameConfig
子组件: WuxiaProgressBar, FlatBar, MiniBodyPart (文件内私有)
状态:
  - 头像: 显示/上传/默认首字
  - 精力条: 当前值/最大值
  - 身躯血量: 7个部位的进度条
  - BUFF列表: [] → 空(不显示) | [n] → 列表显示
  - 装备列表: 固定12槽位
```

#### 4.1.4 RightPanel
```
路径: /components/layout/RightPanel.tsx
Props: 15+ 个 onOpen* 回调, enableHeroinePlan, enableKungfu, onSave, onLoad, visualConfig
子组件: GameButton, MusicPlayerUI
交互模式:
  - 菜单列表: MENU_ITEMS (条件渲染) → SYSTEM_ITEMS
  - 音乐启用时：替换"系统"标题为 MusicPlayerUI
  - 世界演变更新中：按钮添加 animate-pulse
```

#### 4.1.5 MobileQuickMenu
```
路径: /components/layout/MobileQuickMenu.tsx
Props: activeWindow, onMenuClick, enableHeroinePlan, enableKungfu, enableImageManager, enableNovelDecomposition
子组件: QuickButton, MenuTile, IconGlyph (文件内私有，200+行 SVG 图标)
状态: showAllMenus (展开"更多"面板)
布局: 主菜单 6-7列网格 → 全功能 4列网格
```

#### 4.1.6 LandingPage
```
路径: /components/layout/LandingPage.tsx
Props: onStart, onLoad, onImageManager, onWorldbookManager, onNovelDecomposition, onSettings, hasSave
子组件: GameButton, GitHubSyncButton
状态:
  - hasSave=false → "复启寰宇"按钮 disabled + grayscale
```

---

### 4.2 UI 基础组件

#### 4.2.1 GameButton
```
路径: /components/ui/GameButton.tsx
Props: variant ('primary'|'secondary'|'danger'), active, contentClassName, + ButtonHTMLAttributes
变体:
  primary: 黑底金字 → hover 金底黑字, 金色边框+发光
  secondary: 黑底青字 → hover 青底黑字, 青色边框
  danger: 黑底红字 → hover 红底白字, 红色边框
  active: 反转色 + 加强发光
状态: 默认 / hover / active / disabled
CSS特性: skewX(-12deg) 倾斜容器 + 内部 skewX(12deg) 矫正文字
```

#### 4.2.2 ToggleSwitch
```
路径: /components/ui/ToggleSwitch.tsx
Props: checked, onChange, disabled, ariaLabel
状态: off (灰底灰点) / on (金底白点+发光) / disabled (半透明)
```

#### 4.2.3 InlineSelect
```
路径: /components/ui/InlineSelect.tsx
Props: value, options: [{value, label}], onChange, placeholder, disabled
状态: 默认 / open(下拉展开) / disabled / 空选项("暂无可选项")
交互: 点击打开→选择关闭 / Escape关闭 / 外部点击关闭
```

#### 4.2.4 InAppConfirmModal
```
路径: /components/ui/InAppConfirmModal.tsx
Props: open, title, message, confirmText, cancelText, danger, onConfirm, onCancel
状态: 隐藏(open=false→null) / 显示 / danger模式(红按钮)
```

#### 4.2.5 BookLoader
```
路径: /components/ui/BookLoader.tsx
Props: text (默认"推演天机..."), className
作用: 加载态动画（翻书效果 + 脉冲文字）
依赖: styles/components/loader.css
```

#### 4.2.6 Icons (SVG 图标库, 558行)
```
路径: /components/ui/Icons.tsx
包含31个武侠风 SVG 图标 + ItemTypeIcon 映射
图标列表: Swords, Dagger, Shield, Armor, Backpack, Ring, Belt,
          Potion, Gem, Horse, Food, Scroll, Target, Coins, Bolt,
          Mask, Eye, Heart, Battery, Compass, Explosion, Dice,
          Beads, Skull, Mountain, Music, Helmet, Boot, Pants,
          Glove, Users, Mars, Camera, Mirror, Handshake, MapPin,
          Calendar, Sparkles, Lock, YinYang
```

#### 4.2.7 OrnateBorder
```
路径: /components/ui/decorations/OrnateBorder.tsx
Props: children, className (+ HTMLDivAttributes)
效果: 四角金色弧形装饰 + 云纹水印
用途: Settings 等弹窗的装饰边框
```

#### 4.2.8 rarityStyles
```
路径: /components/ui/rarityStyles.ts
枚举: 凡品/良品/上品/极品/绝世/传说
输出: text, border, bg, glow, badge 的 Tailwind 类组合
```

---

### 4.3 核心功能组件

#### 4.3.1 ChatList
```
路径: /components/features/Chat/ChatList.tsx
Props: history, loading, scrollRef, onUpdateHistory, onPolishTurn,
       visualConfig, socialList, playerProfile, renderCount,
       suppressAutoScrollToken, forceScrollToken
状态:
  - 空态: 无历史记录时显示空白
  - 加载态: loading=true 时底部显示流式草稿（思考中/正文）
  - 正常态: 渲染最近 renderCount 条 TurnItem
  - 接近底部: 自动滚动跟随新消息
  - 远离底部: 显示快速置底按钮
行为:
  - 手动上滚 → 暂停自动滚动 → 显示置底按钮
  - 新消息到达且接近底部 → 自动滚动
  - forceScrollToken 变化 → 强制滚动
```

#### 4.3.2 InputArea
```
路径: /components/features/Chat/InputArea.tsx
Props: onSend, onStop, onCancelVariableGeneration, onRegenerate,
       onRecoverParseErrorRaw, onQuickRestart, requestConfirm,
       loading, variableGenerationRunning, canRerollLatest,
       canQuickRestart, openingWorldEvolutionProgress,
       openingPlanningProgress, openingVariableGenerationProgress,
       options: string[]
状态:
  - 空闲: 文本输入框 + 选项按钮
  - 发送中(loading): 显示停止按钮, 文本区禁用
  - 选项模式: 显示快捷行动选项按钮
  - 变量生成中: 显示取消按钮
  - 可重Roll: 显示重Roll按钮
  - 可快速重启: 显示快速重启下拉
  - 开局进度: 显示世界演变/规划/变量生成进度条
  - 错误状态: 显示解析错误恢复按钮
```

#### 4.3.3 SettingsModal
```
路径: /components/features/Settings/SettingsModal.tsx
Props: activeTab, onTabChange, onClose, 20+ 配置/数据 props,
       20+ onSave/onUpdate 回调
标签页 (24个):
  api, image_generation, recall, memory_summary_model, polish,
  world_evolution, variable_model, planning_model, independent_api_gpt,
  novel_decomposition, novel_decomposition_runtime, prompt, storage,
  theme, visual, world, game, reality, tavern_preset, memory, history,
  context, music, npc_management, variable_manager
每个标签页: React.lazy 加载的子组件
```

---

### 4.4 功能弹窗组件通用模式

所有功能弹窗遵循以下模式：

```tsx
// 典型弹窗 Props 接口
{
    // 数据 props - 来自 useGame().state
    character/world/battle/... : 对应数据结构
    // 回调 props - 来自 useGame().actions / setters
    onClose: () => void
    onSave/onAction: (...) => ...
    // 可选配置
    visualConfig/gameConfig/apiConfig
}
```

**弹窗层级与关闭**：
- z-260 左右（高于全局金边 z-100，低于确认弹窗 z-400）
- 通过 setter 函数关闭（如 `setters.setShowInventory(false)`）
- 部分弹窗有嵌套确认弹窗（z-400）

---

### 4.5 移动端弹窗特殊约定

- 所有 `Mobile*` 组件末尾统一添加 `pb-[env(safe-area-inset-bottom)]` 适配安全区
- 移动端弹窗通过 `activeMobileWindow` 统一管理，关闭逻辑为"再次点击同一菜单项"

---

## 5. 交互模式与状态约定

### 5.1 加载状态

| 场景 | 实现方式 |
|------|---------|
| 懒加载组件加载中 | `<懒加载占位>`: 居中"卷轴展开中…"文字 + backdrop-blur |
| AI 消息生成中 | ChatList 底部显示流式草稿 + BookLoader 动画 |
| 开局生成中 | InputArea 上方进度条 (worldEvolution → planning → variable) |
| 世界演变更新中 | RightPanel "世界"按钮变 "世界·更新中" + animate-pulse |
| 记忆总结中 | MemorySummaryFlowModal 多阶段 UI (remind → processing → review) |
| 图片生成队列 | ImageManager 内队列列表 + 状态指示 |

### 5.2 错误状态

| 场景 | 处理方式 |
|------|---------|
| AI 响应解析失败 | InputArea 显示"恢复解析错误"按钮 |
| 世界演变失败 | 通知 toast (z-70)，右侧栏按钮恢复正常 |
| 小说分解失败 | 调度器发出通知，提示重试 |
| 网络/API 错误 | 通过 meta.notifications 系统推送 toast |

### 5.3 空状态

| 场景 | 处理方式 |
|------|---------|
| 无存档 | LandingPage "复启寰宇"按钮 disabled |
| 无 NPC | Social 弹窗内显示空状态提示 |
| 无任务 | Task 弹窗内显示空列表 |
| 无BUFF | LeftPanel BUFF 区域隐藏 |
| 无走马灯事件 | 显示"江湖平静，暂无大事发生..." |
| 无头像 | 显示角色姓名首字 + "上传头像"文字 |

### 5.4 Notifications (Toast) 系统

```
位置: 右下角 (desktop: right-4 bottom-14, mobile: right-4 bottom-16)
层级: z-70
类型: success(绿) / error(红) / info(蓝)
行为: 用户手动关闭，不自动消失
```

### 5.5 确认弹窗系统

```
实现: App.tsx 中的 confirmResolverRef + React.useRef<Promise>
调用: actions 或组件中通过 requestConfirm({title, message, confirmText, cancelText, danger})
返回: Promise<boolean>
层级: z-400
```

---

## 6. 一致性修正路线图

### 6.1 优先级排序（针对"一致性打磨"目标）

#### P0 — 立即修复

**颜色硬编码替换**：
- [ ] 将各组件中的 `rgba(230,200,110,0.x)` 替换为 `rgb(var(--c-wuxia-gold) / x)`
- [ ] 将 `#e6c86e` 替换为 `rgb(var(--c-wuxia-gold))`
- [ ] 涉及文件：TopBar, LeftPanel, RightPanel, ChatList, InputArea, GameButton, Settings 系列

**边框色统一**：
- [ ] 统一弹窗边框为 `border-wuxia-gold/30`（当前 InAppConfirmModal、SettingsModal 用 wuxia-gold，MobileQuickMenu 用 gray-800）
- [ ] 统一面板边框为 `border-border`（当前混用 `border-gray-800`、`border-gray-900`、`border-accent/20`）

#### P1 — 短期优化

**圆角统一**：
- [ ] 弹窗容器统一为 `rounded-2xl`
- [ ] 内层面板统一为 `rounded-xl`
- [ ] 按钮统一为 `rounded`

**间距系统建立**：
- [ ] 定义内边距阶梯：面板 p-3, 弹窗 p-6, 确认窗 p-5
- [ ] 定义外边距阶梯：区块间距 mb-4, 元素间距 gap-2

**文案统一**：
- [ ] 统一加载态文案（当前混用"卷轴展开中…"、"推演天机…"）
- [ ] 统一空状态文案风格

#### P2 — 中期改进

**Dark mode 完整化**：
- [ ] 为 `--c-wuxia-*` 变量添加 dark 变体
- [ ] 确保所有硬编码色值在 dark mode 下可辨识

**UI 文字令牌穿透**：
- [ ] 将组件中的 `text-sm`/`text-xs` 统一迁移到 `var(--ui-*-font-size)` 系统
- [ ] 确保所有按钮使用 `var(--ui-按钮-font-family)`

**响应式一致性**：
- [ ] 补充 Equipment、SaveLoad、WorldbookManager、NovelDecomposition、PromptManager 的移动端适配
- [ ] 统一移动端弹窗的安全区处理

#### P3 — 长期规划

**设计 Token 体系化**：
- [ ] 提取所有颜色/间距/圆角/阴影为集中管理的 CSS 变量或 Tailwind 预设
- [ ] 建立组件级设计 Token 的文档和 Figma/Storybook 映射

**动画参数标准化**：
- [ ] 统一过渡时长（当前混用 200ms, 300ms, 500ms, 700ms）
- [ ] 统一缓动函数

**可访问性**：
- [ ] 补充键盘导航支持
- [ ] 补充屏幕阅读器 aria 标签
- [ ] 确保颜色对比度满足 WCAG AA

---

## 附录 A：组件依赖关系图

```
App.tsx
├── MusicProvider (context)
├── LandingPage
│   ├── GameButton
│   └── GitHubSyncButton
├── TopBar
├── LeftPanel
│   ├── WuxiaProgressBar (内联)
│   ├── FlatBar (内联)
│   └── MiniBodyPart (内联)
├── ChatList
│   ├── TurnItem
│   │   └── MessageRenderers
│   └── BookLoader
├── InputArea
├── RightPanel
│   ├── GameButton
│   └── MusicPlayerUI
├── MobileQuickMenu
│   ├── QuickButton (内联)
│   ├── MenuTile (内联)
│   └── IconGlyph (内联)
├── [Lazy Modals × 30+]
│   ├── OrnateBorder
│   ├── GameButton
│   ├── InlineSelect
│   ├── ToggleSwitch
│   └── Icons (various)
└── InAppConfirmModal
    └── GameButton
```

## 附录 B：关键文件索引

| 文件 | 用途 |
|------|------|
| `tailwind.config.cjs` | Tailwind 主题配置（颜色、字体、动画） |
| `styles/root-theme.css` | CSS 变量定义（武侠色 + 现代极简色） |
| `styles/global.css` | 全局样式、滚动条、自定义动画、clip-path |
| `styles/tailwind.css` | Tailwind 指令导入 |
| `styles/components/loader.css` | BookLoader 翻书动画 CSS |
| `utils/visualSettings.ts` | 视觉设置归一化、区域字体、UI 文字令牌 |
| `components/ui/rarityStyles.ts` | 稀有度颜色映射 |
| `components/ui/Icons.tsx` | SVG 图标库 |
| `types/index.ts` | 全局类型定义入口 |
| `models/system.ts` | 系统配置模型定义 |

---

*本文档将随着项目 UI 的迭代持续更新。*
