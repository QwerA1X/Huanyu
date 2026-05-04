# 前端 UI 架构 — 审计问题解决方案

> 版本：V1.0 | 2026-05-02 | 基于代码审计的精确修复方案
>
> 本文档与《前端UI架构文档》配套，列出每个问题的具体修复步骤、涉及文件和注意事项。
>
> **约束**：本文档仅为方案，不包含任何代码修改。实际执行时按本文档顺序逐项完成。

---

## 目录

- [一、总体策略](#一总体策略)
- [二、迁移任务清单](#二迁移任务清单)
  - [任务 A：替换 GameButton → Button（29 个文件）](#任务-a替换-gamebutton--button)
  - [任务 B：替换 ToggleSwitch → Toggle（23 个文件）](#任务-b替换-toggleswitch--toggle)
  - [任务 C：替换 InlineSelect → Select（15 个文件）](#任务-c替换-inlineselect--select)
  - [任务 D：删除 OrnateBorder 装饰组件](#任务-d删除-ornateborder-装饰组件)
  - [任务 E：迁移 Toast 通知系统](#任务-e迁移-toast-通知系统)
  - [任务 F：统一颜色体系](#任务-f统一颜色体系)
  - [任务 G：采用 AppShell 布局](#任务-g采用-appshell-布局)
  - [任务 H：清理废弃文件](#任务-h清理废弃文件)
- [三、执行顺序建议](#三执行顺序建议)
- [四、风险点与回退策略](#四风险点与回退策略)
- [五、验收检查清单](#五验收检查清单)

---

## 一、总体策略

**不推倒重来，逐文件替换。每一步完成后立即构建验证。**

当前状态：`ui/` 框架 18 个组件已全部实现，代码质量高。挑战不在于"写新代码"，而在于"安全地把 50+ 个文件从旧组件切换到新组件"。

核心原则：

1. **一次只改一个组件类型**。不要同时替换 GameButton 和 ToggleSwitch，分批次来。
2. **先替换再清理**。新增导入不删旧导入，保证构建不中断；确认无误后再删旧代码。
3. **每批 5-8 个文件**。改完一批，`npm run build` 一次，不攒到 30 个文件一起验。
4. **不改功能逻辑**。只改 import 路径和 JSX 标签名与 props，不碰任何业务代码。

---

## 二、迁移任务清单

### 任务 A：替换 GameButton → Button

**影响范围**：29 个文件

**替换模式**：

```
旧：import GameButton from '../../ui/GameButton';
新：import { Button } from '@/ui';

旧：<GameButton variant="primary" onClick={...}>文字</GameButton>
新：<Button variant="primary" onClick={...}>文字</Button>

旧：<GameButton variant="danger" onClick={...}>删除</GameButton>
新：<Button variant="danger" onClick={...}>删除</Button>

旧：<GameButton variant="secondary" ...>
新：<Button variant="secondary" ...>
```

**关键差异**：

| GameButton | Button | 处理方式 |
|-----------|--------|---------|
| `variant="primary"` | `variant="primary"` | 直接映射 |
| `variant="secondary"` | `variant="secondary"` | 直接映射 |
| `variant="danger"` | `variant="danger"` | 直接映射 |
| `-skew-x-12` 倾斜 | 无倾斜 | 删除相关 className 覆盖 |
| 装饰方块（hover 显示） | 无装饰元素 | 删除 decoColor 及相关逻辑 |
| `style={{ fontFamily: 'var(--ui-按钮-*)' }}` | 无内联字体样式 | 删除 style 覆盖，Button 内部已有 uniform 样式 |
| wuxia-gold/cyan/red 色 | ui-accent/ui-danger 色 | 自动接管 |
| `contentClassName` prop | 无 → 通过 `className` | 将 contentClassName 合并到 className |
| `active` prop | 无 → 通过 css 或逻辑 | 如用于"当前激活按钮"，改用 `variant="secondary"` + 自定义 className |

**文件清单（按目录分组，建议每批 5-8 个）**：

*第 1 批（布局层，影响面最广）*：

| # | 文件 | 用途 |
|---|------|------|
| 1 | `components/layout/RightPanel.tsx` | 15 个功能菜单按钮 |
| 2 | `components/layout/LandingPage.tsx` | 首页入口按钮 |
| 3 | `components/layout/` 其他 | 检查无遗漏 |

*第 2 批（聊天/基础功能）*：

| # | 文件 | 用途 |
|---|------|------|
| 4 | `components/features/Chat/TurnItem.tsx` | 回合操作按钮（重试/编辑等） |
| 5 | `components/features/Character/CharacterModal.tsx` | 角色面板按钮 |
| 6 | `components/features/SaveLoad/SaveLoadModal.tsx` | 存档/读档按钮 |
| 7 | `components/features/PromptManager/PromptManagerModal.tsx` | 提示词管理按钮 |
| 8 | `components/features/NewGame/NewGameWizard.tsx` | 新游戏向导按钮 |

*第 3 批（Settings 子面板，每组约 4 个）*：

| # | 文件 |
|---|------|
| 9 | `components/features/Settings/ApiSettings.tsx` |
| 10 | `components/features/Settings/GameSettings.tsx` |
| 11 | `components/features/Settings/HeroinePlanModelSettings.tsx` |
| 12 | `components/features/Settings/CurrentNovelDecompositionInjectionSettings.tsx` |
| 13 | `components/features/Settings/ImageGenerationSettings.tsx` |
| 14 | `components/features/Settings/IndependentApiGptModeSettings.tsx` |
| 15 | `components/features/Settings/MemorySettings.tsx` |
| 16 | `components/features/Settings/MemorySummaryModelSettings.tsx` |
| 17 | `components/features/Settings/NovelDecompositionApiSettings.tsx` |
| 18 | `components/features/Settings/NovelDecompositionSettings.tsx` |
| 19 | `components/features/Settings/PlanningModelSettings.tsx` |
| 20 | `components/features/Settings/PolishModelSettings.tsx` |
| 21 | `components/features/Settings/PromptManager.tsx` |
| 22 | `components/features/Settings/RealitySettings.tsx` |
| 23 | `components/features/Settings/RecallModelSettings.tsx` |
| 24 | `components/features/Settings/StorageManager.tsx` |
| 25 | `components/features/Settings/StoryPlanModelSettings.tsx` |
| 26 | `components/features/Settings/TavernPresetSettings.tsx` |
| 27 | `components/features/Settings/VariableModelSettings.tsx` |
| 28 | `components/features/Settings/VisualSettings.tsx` |
| 29 | `components/features/Settings/WorldEvolutionModelSettings.tsx` |
| 30 | `components/features/Settings/WorldSettings.tsx` |
| 31 | `components/features/NewGame/mobile/MobileNewGameWizard.tsx` |

---

### 任务 B：替换 ToggleSwitch → Toggle

**影响范围**：约 23 个文件

**替换模式**：

```
旧：import ToggleSwitch from '../../ui/ToggleSwitch';
新：import { Toggle } from '@/ui';

旧：<ToggleSwitch checked={value} onChange={setValue} disabled={...} />
新：<Toggle checked={value} onChange={setValue} disabled={...} />

旧：<ToggleSwitch checked={value} onChange={setValue} />
新：<Toggle checked={value} onChange={setValue} label="开关说明" />
```

**关键差异**：

| ToggleSwitch | Toggle | 处理方式 |
|-------------|--------|---------|
| `checked` | `checked` | 完全兼容 |
| `onChange` | `onChange` | 完全兼容 |
| `disabled` | `disabled` | 完全兼容 |
| 无 label | 有 `label` prop | 可选添加，提升可访问性 |
| wuxia-gold 色 | ui-accent 色 | 自动接管 |
| paper-white 点 | white 点 | 自动接管 |

**文件清单**：

| # | 文件 |
|---|------|
| 1 | `components/features/Character/CharacterModal.tsx` |
| 2 | `components/features/Social/ImageManagerModal.tsx` |
| 3 | `components/features/Social/mobile/MobileImageManagerModal.tsx` |
| 4 | `components/features/Worldbook/WorldbookManagerModal.tsx` |
| 5 | `components/features/Settings/GameSettings.tsx` |
| 6 | `components/features/Settings/HeroinePlanModelSettings.tsx` |
| 7 | `components/features/Settings/ImageGenerationSettings.tsx` |
| 8 | `components/features/Settings/IndependentApiGptModeSettings.tsx` |
| 9 | `components/features/Settings/MemorySummaryModelSettings.tsx` |
| 10 | `components/features/Settings/NovelDecompositionApiSettings.tsx` |
| 11 | `components/features/Settings/NovelDecompositionSettings.tsx` |
| 12 | `components/features/Settings/PlanningModelSettings.tsx` |
| 13 | `components/features/Settings/PolishModelSettings.tsx` |
| 14 | `components/features/Settings/PromptManager.tsx` |
| 15 | `components/features/Settings/RealitySettings.tsx` |
| 16 | `components/features/Settings/RecallModelSettings.tsx` |
| 17 | `components/features/Settings/StorageManager.tsx` |
| 18 | `components/features/Settings/StoryPlanModelSettings.tsx` |
| 19 | `components/features/Settings/TavernPresetSettings.tsx` |
| 20 | `components/features/Settings/VariableModelSettings.tsx` |
| 21 | `components/features/Settings/WorldEvolutionModelSettings.tsx` |

注：此任务可与任务 A 合并执行——同一个文件通常同时 import GameButton 和 ToggleSwitch，一次改完更高效。

---

### 任务 C：替换 InlineSelect → Select

**影响范围**：约 15 个文件

**替换模式**：

```
旧：import InlineSelect from '../../ui/InlineSelect';
新：import { Select } from '@/ui';
import type { SelectOption } from '@/ui';

旧：<InlineSelect
      value={model}
      options={['gemini', 'claude', 'openai']}
      onChange={setModel}
      placeholder="选择模型"
    />
新：<Select
      value={model}
      options={[
        { value: 'gemini', label: 'Gemini' },
        { value: 'claude', label: 'Claude' },
        { value: 'openai', label: 'OpenAI' },
      ]}
      onChange={setModel}
      placeholder="选择模型"
    />
```

**关键差异（需要手动适配）**：

| InlineSelect | Select | 适配工作 |
|-------------|--------|---------|
| `options: string[]` | `options: { value: string; label: string }[]` | **需要转换** — 将字符串数组转为 `{ value, label }` 数组 |
| `onChange: (v: string) => void` | `onChange: (v: string) => void` | 完全兼容 |
| `value: string` | `value: string` | 完全兼容 |
| `placeholder?: string` | `placeholder?: string` | 完全兼容 |
| `disabled?: boolean` | `disabled?: boolean` | 完全兼容 |
| 搜索过滤（自动支持） | 搜索过滤（自动支持） | 行为一致 |
| wuxia-gold 色 | ui-accent 色 | 自动接管 |
| bg-black/30 硬编码底 | bg-ui-elevated | 自动接管 |

**options 数组转换示例**：

```typescript
// 如果原代码是：
const modelOptions = ['gemini', 'claude', 'openai'];

// 需要改为：
import type { SelectOption } from '@/ui';
const modelOptions: SelectOption[] = [
  { value: 'gemini', label: 'Gemini' },
  { value: 'claude', label: 'Claude' },
  { value: 'openai', label: 'OpenAI' },
];
```

**注意**：如果原 options 数组由 props 传入（如 Settings 面板中的模型列表），需要在**调用方**将 `string[]` 转换为 `SelectOption[]`，而非在组件内部转换。

**文件清单**：

| # | 文件 |
|---|------|
| 1 | `components/features/NewGame/NewGameWizard.tsx` |
| 2 | `components/features/NewGame/mobile/MobileNewGameWizard.tsx` |
| 3 | `components/features/Settings/ApiSettings.tsx` |
| 4 | `components/features/Settings/HeroinePlanModelSettings.tsx` |
| 5 | `components/features/Settings/ImageGenerationSettings.tsx` |
| 6 | `components/features/Settings/MemorySummaryModelSettings.tsx` |
| 7 | `components/features/Settings/NovelDecompositionApiSettings.tsx` |
| 8 | `components/features/Settings/NovelDecompositionSettings.tsx` |
| 9 | `components/features/Settings/PlanningModelSettings.tsx` |
| 10 | `components/features/Settings/PolishModelSettings.tsx` |
| 11 | `components/features/Settings/RecallModelSettings.tsx` |
| 12 | `components/features/Settings/StoryPlanModelSettings.tsx` |
| 13 | `components/features/Settings/VariableModelSettings.tsx` |
| 14 | `components/features/Settings/VisualSettings.tsx` |
| 15 | `components/features/Settings/WorldEvolutionModelSettings.tsx` |

---

### 任务 D：删除 OrnateBorder 装饰组件

**影响范围**：4 个文件 + 删除 1 个源文件

**操作**：

1. 删除以下文件中的 `import { OrnateBorder } from ...` 行
2. 删除以下文件中的 `<OrnateBorder />` JSX 标签（通常包裹在最外层 `<div>` 内）
3. 删除 `components/ui/decorations/OrnateBorder.tsx` 源文件
4. 删除 `components/ui/decorations/` 目录（如果为空）

**文件清单**：

| # | 文件 |
|---|------|
| 1 | `components/features/NewGame/NewGameWizard.tsx` |
| 2 | `components/features/NewGame/mobile/MobileNewGameWizard.tsx` |
| 3 | `components/features/NovelDecomposition/NovelDecompositionWorkbenchModal.tsx` |
| 4 | `components/features/Settings/SettingsModal.tsx` |

**OrnateBorder 的典型用法**（搜索即定位）：

```tsx
// 删除下面这整行
<OrnateBorder />
```

移除后弹窗外观从"四角金弧云纹"切换为纯色底的无装饰面板，与极简风一致。

---

### 任务 E：迁移 Toast 通知系统

**影响范围**：`App.tsx` 第 893-921 行

**当前状态**（硬编码 Tailwind 颜色）：

```tsx
{meta.notifications && meta.notifications.length > 0 && (
  <div className="absolute right-4 bottom-16 md:bottom-14 z-[70] flex flex-col gap-2 pointer-events-none">
    {meta.notifications.map((toast) => (
      <div className={`... ${toast.tone === 'success' ? 'border-emerald-600/50 bg-emerald-950/85'
        : toast.tone === 'error' ? 'border-red-600/50 bg-red-950/85'
        : 'border-sky-600/50 bg-sky-950/85'}`}>
        ...
      </div>
    ))}
  </div>
)}
```

**目标**：使用 `ui/ToastProvider` + `useToast` hook。

**操作步骤**：

1. 在 `App.tsx` 中删除第 893-921 行的硬编码 Toast 渲染块
2. 找到 `actions.pushNotification` 的所有调用处，替换为 `toast.success()` / `toast.error()` / `toast.warning()` / `toast.info()`
3. 在 App 组件根处包裹 `<ToastProvider>`

**actions.pushNotification 调用处**（需 grep 确认全部）：

```
// 示例转换：
旧：actions.pushNotification({ title: '保存成功', message: '...', tone: 'success' });
新：toast.success('...', { title: '保存成功' });

旧：actions.pushNotification({ title: '错误', message: '...', tone: 'error' });
新：toast.error('...', { title: '错误' });
```

**关键文件**（需搜索 `pushNotification` 确认完整列表）：

| # | 文件 | 说明 |
|---|------|------|
| 1 | `App.tsx` | 删除硬编码 Toast 渲染 + 包裹 ToastProvider |
| 2 | `hooks/useGame/` 下各 workflow 文件 | 替换 pushNotification 调用 |
| 3 | 所有调用 `actions.pushNotification` 的组件 | 替换为 toast.xxx() |

**注意**：如果 `pushNotification` 在 `useGame` 之外被大量调用（如 services/ 层），可能需要保留 `pushNotification` 函数签名，但将其内部实现改为调用 `useToast`。这需要确认调用链后再决定方案。

---

### 任务 F：统一颜色体系

**目标**：删除旧现代色（`primary-bg`, `secondary-bg`, `primary-text`, `secondary-text`, `border`, `accent`），全项目统一为 `ui-*` 前缀。

**替换映射表**：

| 旧类名 | 新类名 | 说明 |
|--------|--------|------|
| `bg-primary-bg` | `bg-ui-base` | 主背景 |
| `bg-primary-bg/95` 等变体 | `bg-ui-base/95` | 半透明背景 |
| `bg-secondary-bg` | `bg-ui-elevated` | 次级背景 |
| `text-primary-text` | `text-ui-text` | 主文字色（亮底深字） |
| `text-secondary-text` | `text-ui-text-secondary` | 次文字色 |
| `border-border` | `border-ui-border` | 默认边框 |
| `text-accent` | `text-ui-accent` | 品牌强调色文字 |
| `border-accent/20` | `border-ui-accent/20` | 品牌色边框 |
| `from-accent/50` 等渐变 | `from-ui-accent/50` | 品牌色渐变 |

**App.tsx 中的具体替换点**（行号对应审计时的版本）：

| 行 | 旧代码 | 新代码 |
|----|--------|--------|
| 726 | `bg-primary-bg` | `bg-ui-base` |
| 729 | `bg-primary-bg/90 border-b border-border` | `bg-ui-elevated/90 border-b border-ui-border` |
| 743 | `bg-primary-bg/95 border-r border-border` | `bg-ui-base/95 border-r border-ui-border` |
| 862 | `bg-primary-bg/95 border-l border-border` | `bg-ui-base/95 border-l border-ui-border` |

**body 标签**（`index.html` 第 57 行）：

```html
旧：<body class="bg-primary-bg text-primary-text ...">
新：<body class="bg-ui-base text-ui-text ...">
```

**验证**：替换完成后，在项目中 grep 以下关键词，结果应为空（仅 `tailwind.config.cjs` 中可保留）：

```
primary-bg
secondary-bg
primary-text
secondary-text
border-border
text-accent（仅在 UI 框架内部定义中出现，应用层不应出现）
```

**删除旧 CSS 变量**（任务 F 最后一步）：

从 `styles/root-theme.css` 中删除旧现代色变量块（第 12-29 行），或直接删除整个文件，因为 `ui/theme.css` 已完全覆盖。

从 `tailwind.config.cjs` 中删除旧现代色映射（第 28-34 行）。

---

### 任务 G：采用 AppShell 布局

**影响范围**：`App.tsx` 第 726-1000 行（游戏视图的三栏布局）

**当前状态**：App.tsx 手写了完整的三栏布局（约 270 行），包括硬编码的 `w-[14.285714%]` 列宽。

**目标**：使用 `<AppShell>` 替代手写布局，减少 App.tsx 约 200 行。

**AppShell 接口（已实现）**：

```tsx
interface AppShellProps {
  header?: React.ReactNode;      // TopBar
  sidebar?: React.ReactNode;     // LeftPanel
  aside?: React.ReactNode;       // RightPanel
  footer?: React.ReactNode;      // MobileQuickMenu
  children: React.ReactNode;     // ChatList + InputArea
  sidebarOpen?: boolean;         // 移动端左栏控制
  asideOpen?: boolean;           // 移动端右栏控制
  onSidebarToggle?: () => void;
  onAsideToggle?: () => void;
}
```

**迁移后的游戏视图结构（示意）**：

```tsx
{state.view === 'game' && (
  <AppShell
    header={
      <TopBar ... />
    }
    sidebar={
      <LeftPanel ... />
    }
    aside={
      <RightPanel ... />
    }
    footer={
      <>
        <MobileQuickMenu ... />
        {!hideBottomTicker && <TickerBar ... />}  {/* 走马灯 */}
      </>
    }
    sidebarOpen={showCharacter}       // 移动端角色面板
    asideOpen={state.showSettings}    // 或其他移动端面板
    onSidebarToggle={() => setShowCharacter(prev => !prev)}
    onAsideToggle={closeSettings}
  >
    {/* 主内容区 — Chat */}
    <ChatList ... />
    <InputArea ... />
  </AppShell>
)}
```

**需要解决的设计问题**：

1. **走马灯 (Ticker)** — AppShell 的 `footer` 插槽只有底部一个位置。桌面端的走马灯需要放在 `main` 和 `footer` 之间，或作为 `children` 的一部分放在 ChatArea 下方。建议：将走马灯移到 ChatArea 内部底部（`flex flex-col` 中 ChatArea 的 `shrink-0` 子元素）。

2. **Toast 通知层** — AppShell 不包含 Toast 渲染，ToastProvider 应在 AppShell 外层包裹，与现有架构一致。

3. **背景图片** — 当前背景图渲染在 Chat 区域内部（755-762 行），迁移到 AppShell 后位置不变，因为它在 `children` 内。

4. **移动端面板切换** — 现有移动端通过 `activeMobileWindow` 字符串标识当前打开的面板。AppShell 的 `sidebarOpen`/`asideOpen` 是布尔值，需建立映射关系。

**建议**：此任务放在最后执行（Phase 4），因为：
- 布局迁移风险最高（改动 App.tsx 核心结构）
- 需要完全理解现有交互（移动端面板、走马灯、背景图隐藏按钮等）
- 前面的组件级迁移如果不先做完，AppShell 也会引用旧颜色

---

### 任务 H：清理废弃文件

在所有迁移任务完成后，以下文件可安全删除：

| 文件 | 原因 |
|------|------|
| `components/ui/GameButton.tsx` | 已被 `ui/Button` 替代 |
| `components/ui/ToggleSwitch.tsx` | 已被 `ui/Toggle` 替代 |
| `components/ui/InlineSelect.tsx` | 已被 `ui/Select` 替代 |
| `components/ui/InAppConfirmModal.tsx` | 已被 `ui/Modal(variant='alert')` 替代 |
| `components/ui/decorations/OrnateBorder.tsx` | 已被删除（任务 D） |
| `styles/root-theme.css` | 已被 `ui/theme.css` 替代（任务 F） |

以下文件保留但清理内容：

| 文件 | 操作 |
|------|------|
| `styles/global.css` | 删除 deprecated 动画定义块（第 63-84 行），它们已是空实现。保留其他全局样式（scrollbar, clip-path 等）。 |
| `tailwind.config.cjs` | 删除旧现代色映射（`primary-bg`, `secondary-bg`, `primary-text`, `secondary-text`, `border`, `accent`）。暂时保留 `wuxia-*` 和 `ink-*` 映射——在所有引用它们的地方（LeftPanel 的 --wuxia-* vars）迁移完毕后再删。 |
| `components/layout/LeftPanel.tsx` | 替换 `--wuxia-*` 局部 CSS 变量为 `--ui-*` 等效色，移除 `animate-wuxia-flow` 类名引用 |
| `components/layout/MobileQuickMenu.tsx` | 移除 `animate-wuxia-music-disc-rotation` 和 `animate-cd-edge-flow` 类名引用（它们已是空实现，但类名残留会让人困惑） |

---

## 三、执行顺序建议

```
第零步：构建验证基线
  └── npm run build → 确认通过，记录构建输出

第一步：基础设施准备
  ├── 确认 ui/index.ts 导出无误
  ├── 确认 tailwind.config.cjs 中 ui-* 颜色映射完整
  └── 确认 ui/theme.css 中变量定义完整

第二步：表单组件替换（Settings 面板为核心）
  ├── 批 1：Settings 子面板 8 个文件（同时替换 GameButton + ToggleSwitch + InlineSelect）
  ├── 批 2：Settings 子面板 8 个文件（同上）
  ├── 批 3：Settings 子面板剩余文件
  ├── 批 4：Settings 主面板 (SettingsModal.tsx) — 同时执行任务 D（删 OrnateBorder）
  ├── 批 5：ImageManager, WorldbookManager 等其他 Settings 入口
  └── 批 6：NewGame 向导（同时执行任务 D）

第三步：布局层替换
  ├── RightPanel.tsx（15 个菜单按钮 — 影响面最大，优先）
  ├── LandingPage.tsx（首页按钮）
  ├── TurnItem.tsx（回合操作按钮）
  ├── CharacterModal.tsx
  ├── SaveLoadModal.tsx
  └── PromptManagerModal.tsx

第四步：特殊组件
  ├── 任务 D：确认 OrnateBorder 已从全部 4 个文件删除
  ├── 任务 F：统一颜色体系（全局替换 primary-bg → ui-base 等）
  └── 任务 H：清理废弃文件（GameButton, ToggleSwitch, InlineSelect 等）

第五步：系统级迁移
  ├── 任务 E：Toast 通知系统迁移
  └── 任务 G：AppShell 布局迁移

第六步：最终清理
  ├── 全局 grep wuxia-gold/wuxia-cyan/wuxia-red/ink-black — 确认仅 LeftPanel 局部变量残留
  ├── 全局 grep primary-bg — 确认全部消除
  ├── 全局 grep GameButton/ToggleSwitch/InlineSelect — 确认无引用
  ├── npm run build → 最终验证
  └── 在浏览器中浏览全部页面 → 视觉回归验证
```

---

## 四、风险点与回退策略

### 高风险

| 风险 | 描述 | 缓解措施 |
|------|------|---------|
| **RightPanel 按钮错位** | 15 个功能按钮从 GameButton 切换到 Button 后，skewX 倾斜消失可能导致布局变化 | 先改一个按钮做 A/B 对比截图 |
| **Select options 类型不兼容** | InlineSelect 用 `string[]`，Select 用 `{ value, label }[]`，涉及多文件的数据结构变更 | 先在一个 Settings 子面板试点 |
| **AppShell 布局破损** | AppShell 替换手写布局后，移动端面板切换、走马灯位置等可能异常 | 此任务放在最后，前面所有任务都通过后单独处理 |
| **Toast 推送渠道断裂** | pushNotification 被 useGame 内多处调用，改为 useToast 可能需要 Context 穿透 | 先在 App 层保留 pushNotification，内部转发到 toast，不直接替换调用方 |

### 中风险

| 风险 | 描述 | 缓解措施 |
|------|------|------|
| **Settings 24 个标签页视觉不一致** | 逐个替换过程中，部分标签页已迁移、部分未迁移，视觉割裂 | 每个 Settings 标签页独立，互不影响；分批完成即可 |
| **旧 CSS 变量删除导致旧组件报错** | 删除 `styles/root-theme.css` 后，仍引用 `--c-wuxia-*` 的组件（LeftPanel）会失效 | 确认全项目无 `--c-*` 引用后再删除 |
| **Tailwind 类名失效** | 删除 `primary-bg` 映射后，未替换的 `bg-primary-bg` 将无样式 | 全局 grep 替换完后再删 config |

### 回退策略

- **每次修改前 git commit**。最坏情况下 `git reset --hard HEAD~1`。
- **每批构建验证**。构建不过立刻修，不攒着。
- **旧组件并行保留**。在新组件的 import 生效前，不删除旧组件的 import；`npm run build` 通过后再删。

---

## 五、验收检查清单

迁移全部完成后，逐项验证：

### 代码层面

- [ ] `grep -r "GameButton" --include="*.tsx" --include="*.ts" components/` → 结果为 0
- [ ] `grep -r "ToggleSwitch" --include="*.tsx" --include="*.ts" components/` → 结果为 0
- [ ] `grep -r "InlineSelect" --include="*.tsx" --include="*.ts" components/` → 结果为 0
- [ ] `grep -r "InAppConfirmModal" --include="*.tsx" --include="*.ts" components/` → 结果为 0
- [ ] `grep -r "OrnateBorder" --include="*.tsx" --include="*.ts" components/` → 结果为 0
- [ ] `grep -r "primary-bg\|secondary-bg\|primary-text\|secondary-text" --include="*.tsx" --include="*.ts" .` → 结果为 0（排除 tailwind.config.cjs）
- [ ] `grep -r "border-border" --include="*.tsx" --include="*.ts" .` → 结果为 0
- [ ] `grep -r "text-accent" --include="*.tsx" --include="*.ts" components/` → 结果为 0（排除 ui/ 内部）
- [ ] `grep -r "import.*from.*['\"]\.\.?/ui/GameButton" --include="*.tsx"` → 结果为 0
- [ ] `npm run build` → 零 error，零 warning（除 chunk 大小告警）

### 文件层面

- [ ] `components/ui/GameButton.tsx` 已删除
- [ ] `components/ui/ToggleSwitch.tsx` 已删除
- [ ] `components/ui/InlineSelect.tsx` 已删除
- [ ] `components/ui/InAppConfirmModal.tsx` 已删除
- [ ] `components/ui/decorations/OrnateBorder.tsx` 已删除
- [ ] `styles/root-theme.css` 已删除或内容清空（仅保留 `ui/theme.css` 为唯一颜色来源）

### 视觉层面（浏览器验证）

- [ ] 首页 (LandingPage)：按钮为圆角矩形、无倾斜、无金边装饰方块
- [ ] 游戏视图：右侧 15 个功能按钮同上
- [ ] 设置面板：所有 Toggle 为蓝灰色 modern 风格，所有 Select 为统一 ui-accent 边框
- [ ] 新游戏向导：无四角金弧装饰（OrnateBorder 已移除）
- [ ] 确认对话框：使用新 Modal + Button，无 wuxia 色残留
- [ ] Toast 通知：使用 ui/Toast 系统，颜色为语义色（绿/红/黄/蓝），出现在右下角
- [ ] 暗色/亮色切换：颜色平滑过渡，无不协调色块

### 性能层面

- [ ] 首屏加载无额外增大（新组件比旧组件更轻量——无 skewX 计算、无装饰元素）
- [ ] `npm run build` 后 chunk 大小不增加（预期减少，因为去掉了旧组件的复杂样式）

---

*本文档与《前端UI架构文档.md》互为配套：架构文档描述"目标是什么"，本方案文档描述"如何到达目标"。执行时按本文档顺序逐项完成。*
