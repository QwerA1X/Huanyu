# 世界观模板开发指南

寰宇沙盘的多世界观模板系统允许通过声明式配置创建新的叙事世界观，无需修改主应用逻辑。

---

## 1. 架构概述

模板系统采用三层架构，从下到上依次为：

- **通用应用层** — 路由、布局、聊天 UI、AI 请求、存档管理、设置面板。该层通过 `getWorldTemplate()` 和 `isWorldTemplatePanelEnabled()` 读取模板配置，决定哪些 UI 面板可见、哪些游戏规则生效。
- **通用叙事内核** — 角色、NPC、地点、事件、物品、关系、记忆、剧情、世界书。这些数据结构对所有模板通用，但部分字段（如功法列表、装备槽位）仅在特定模板下被 AI 上下文包含。
- **世界观模板层** — 模板声明（`WorldTemplateDefinition`）、模板状态（`templateState`）、模板专属提示词（`promptIds`）、模板专属面板（`panels/`）。每个新世界观的业务规则和 UI 差异均在此层实现。

```
应用层          App.tsx, RightPanel, MobileQuickMenu, NewGameWizard
                  ↓ getWorldTemplate() / isWorldTemplatePanelEnabled()
叙事内核        角色/世界/社交/战斗/门派/剧情/记忆/世界书 (通用数据结构)
                  ↓ templateAwareGameConfig / 构建运行时提示词池
模板层          WorldTemplateDefinition → enabledPanels, promptIds, defaultTemplateState
                  → panels/ (专属UI)  → xxxState.ts (状态辅助)
```

---

## 2. 快速开始

以下是一个最小可用的模板示例（假设已注册 ID `minimal`）：

```typescript
// worldTemplates/minimal/index.ts
import type { WorldTemplateDefinition } from '../types';

export const minimalWorldTemplate: WorldTemplateDefinition = {
  id: 'minimal',
  name: 'Minimal Narrative',
  description: 'A minimal narrative template for quick prototyping.',
  genre: 'general',
  enabledPanels: [
    'character',
    'social',
    'world',
    'story',
    'memory',
    'save',
    'load',
    'settings'
  ],
  defaultTemplateState: {
    minimal: {
      // 所有模板专属字段放在以模板ID命名的命名空间下
    }
  }
};
```

最少需要的内容：
1. 在 `types.ts` 的 `WorldTemplateId` 中注册新 ID
2. 在 `index.ts` 的 `worldTemplateList` 和 `worldTemplateRegistry` 中注册
3. 创建一个包含 `id`、`name`、`description`、`genre`、`enabledPanels`、`defaultTemplateState` 的定义对象

---

## 3. 模板定义规范 (WorldTemplateDefinition)

定义文件：`worldTemplates/types.ts`

```typescript
export type WorldTemplateId = 'base' | 'wuxia' | 'modern';

export type WorldTemplatePanelId =
  | 'character'
  | 'inventory'
  | 'equipment'
  | 'battle'
  | 'team'
  | 'social'
  | 'kungfu'
  | 'world'
  | 'map'
  | 'sect'
  | 'task'
  | 'agreement'
  | 'story'
  | 'heroinePlan'
  | 'memory'
  | 'imageManager'
  | 'novelDecomposition'
  | 'save'
  | 'load'
  | 'settings';

export interface WorldTemplateDefinition {
  id: WorldTemplateId;                    // 模板唯一标识，必须先在 WorldTemplateId 中注册
  name: string;                           // 显示名称（用于 UI）
  description: string;                    // 描述文本（用于 UI 提示）
  genre: string;                          // 类型标签（'general' | 'wuxia' | 'modern' 等）
  enabledPanels: WorldTemplatePanelId[];  // 该模板启用的面板列表
  defaultTemplateState: Record<string, unknown>; // 模板专属默认状态
  promptIds?: string[];                   // 模板专属提示词 ID 列表
  promptGroups?: string[];                // 模板专属提示词组名称
}
```

### 3.1 `id` — 模板标识

必须先在 `types.ts` 的 `WorldTemplateId` 联合类型中注册。目前支持：`'base'` | `'wuxia'` | `'modern'`。

### 3.2 `enabledPanels` — 面板白名单

完整面板 ID 对照表：

| 面板 ID | 面板名称 | 所属范围 | 说明 |
|---------|---------|---------|------|
| `character` | 角色 | 通用 | 角色属性、状态查看与编辑 |
| `inventory` | 物品 | 通用 | 物品列表管理 |
| `equipment` | 装备 | 武侠专属 | 装备槽位管理与穿戴 |
| `battle` | 战斗 | 武侠专属 | 战斗状态与回合制操作 |
| `team` | 队伍 | 武侠专属 | 队友管理 |
| `social` | 社交 | 通用 | NPC 关系网络 |
| `kungfu` | 功法 | 武侠专属 | 功法学习与修炼 |
| `world` | 世界 | 通用 | 世界状态查看 |
| `map` | 地图 | 通用 | 世界地图展示 |
| `sect` | 门派 | 武侠专属 | 门派信息与管理 |
| `task` | 任务 | 通用 | 任务列表 |
| `agreement` | 约定 | 通用 | 与他人达成的约定 |
| `story` | 剧情 | 通用 | 剧情线索与路线 |
| `heroinePlan` | 女主计划 | 通用 | 女主剧情规划 |
| `memory` | 记忆 | 通用 | 角色记忆系统 |
| `imageManager` | 图片管理 | 通用 | 角色/场景图片管理 |
| `novelDecomposition` | 小说分解 | 通用 | 原作文本分解工具 |
| `save` | 存档 | 通用 | 保存游戏 |
| `load` | 读档 | 通用 | 读取存档 |
| `settings` | 设置 | 通用 | 游戏设置 |

**规则：**
- `'equipment'`、`'battle'`、`'team'`、`'kungfu'`、`'sect'` 是武侠专属面板，非武侠模板不应包含。
- `'save'`、`'load'`、`'settings'` 对所有模板必须启用（用户需要基本操作）。
- 非武侠模板的面板集合应以 `base` 模板为参考基准。

### 3.3 `defaultTemplateState` — 模板默认状态

**命名空间约定：** 所有模板专属状态必须放在以模板 ID 命名的键下：

```typescript
defaultTemplateState: {
  wuxia: { /* 武侠专属字段 */ },
  // 或
  modern: { /* 现代专属字段 */ },
  // 通用模板可以为空
}
```

- `base` 模板：`defaultTemplateState: {}`（无专属状态）
- `wuxia` 模板：命名空间 `wuxia`，包含 `equipment`、`inventory`、`kungfu`、`realm`、`battle`、`team`、`sect`、`jianghu`
- `modern` 模板：命名空间 `modern`，包含 `character`（`occupation`、`socialRole`、`personalGoal`）和 `world`（`city`、`era`、`institutions`、`socialNetwork`）

### 3.4 `promptIds` — 模板专属提示词 ID

列出该模板专属的提示词 ID。在 `promptRuntime.ts` 中，非 wuxia 模板会自动过滤掉 `WUXIA_TEMPLATE_PROMPT_IDS`（定义在 `wuxia/prompts.ts` 中的 `wuxiaPromptIds`）。

### 3.5 `promptGroups` — 模板专属提示词组

用于 UI 展示或功能分组。参见 `wuxia/prompts.ts` 中的 `wuxiaPromptGroups`。

---

## 4. 目录结构规范

```
worldTemplates/
├── types.ts                  # 类型定义 (WorldTemplateId, WorldTemplatePanelId, WorldTemplateDefinition)
├── index.ts                  # 注册表 (list, registry, normalize, getTemplate, isEnabled, createDefaultState)
├── base.ts                   # base 通用叙事模板定义
├── wuxia.ts                  # wuxia 武侠模板定义
├── wuxiaState.ts             # wuxia 状态辅助函数 (build/merge/extract/apply/创建通用角色/创建通用世界)
├── modernState.ts            # modern 状态辅助函数 (build/merge)
├── wuxia/
│   ├── prompts.ts            # wuxia 专属提示词 ID 和组
│   └── panels/               # wuxia 专属面板组件 (Phase 4 迁移)
│       ├── BattleModal.tsx
│       ├── EquipmentModal.tsx
│       ├── KungfuModal.tsx
│       ├── MobileBattleModal.tsx
│       ├── MobileKungfuModal.tsx
│       ├── MobileSect.tsx
│       ├── MobileTeamModal.tsx
│       ├── SectModal.tsx
│       └── TeamModal.tsx
└── modern/
    ├── index.ts              # modern 模板定义
    ├── prompts.ts            # modern 提示词 ID (当前为空)
    └── schema.ts             # modern 状态类型定义 (ModernTemplateState)
```

---

## 5. 创建新模板 — 分步指南

### Step 1: 注册模板 ID

编辑 `worldTemplates/types.ts`，在 `WorldTemplateId` 中添加新 ID：

```typescript
export type WorldTemplateId = 'base' | 'wuxia' | 'modern' | '你的模板ID';
```

如果新模板需要全新的面板类型，也在 `WorldTemplatePanelId` 中添加。**注意：**添加面板 ID 还需要同步修改 `RightPanel.tsx` 和 `MobileQuickMenu.tsx` 的面板路由逻辑（如有对应的 UI 实现）。

### Step 2: 创建模板目录和文件

创建 `worldTemplates/你的模板ID/` 目录，包含以下文件：

**`prompts.ts`** — 模板专属提示词 ID 列表：

```typescript
export const 你的模板PromptIds: readonly string[] = [];
export const 你的模板PromptGroups: readonly string[] = [];
```

如果有专属提示词，在本文件中列出所有 ID。提示词本身在 `prompts/` 目录的提示词池中定义。

**`schema.ts`** — 模板状态类型定义：

```typescript
export interface 你的TemplateState {
  // 定义此模板专属的状态类型
}
```

**`index.ts`** — 模板定义：

```typescript
import type { WorldTemplateDefinition } from '../types';
import { 你的模板PromptIds, 你的模板PromptGroups } from './prompts';

export const 你的模板WorldTemplate: WorldTemplateDefinition = {
  id: '你的模板ID',
  name: '显示名称',
  description: '模板描述',
  genre: '你的类型',
  enabledPanels: [
    // 从 base 模板复制通用面板列表，排除武侠专属面板
    'character', 'inventory', 'social', 'world', 'map',
    'task', 'agreement', 'story', 'heroinePlan', 'memory',
    'imageManager', 'novelDecomposition', 'save', 'load', 'settings'
  ],
  defaultTemplateState: {
    你的模板ID: {
      // 命名空间约定
    }
  },
  promptIds: [...你的模板PromptIds],
  promptGroups: [...你的模板PromptGroups]
};
```

### Step 3: （可选）创建状态辅助文件

如果模板有专属状态需要与存档系统交互，创建 `worldTemplates/你的模板IDState.ts`。

状态辅助函数应遵循以下命名约定：

| 函数 | 用途 | 示例文件 |
|------|------|---------|
| `buildXxxTemplateState` | 从运行时状态构建模板专属状态快照 | `wuxiaState.ts` → `构建武侠模板状态` |
| `mergeXxxTemplateState` | 合并模板状态到存档的 templateState | `wuxiaState.ts` → `合并武侠模板状态` |
| `extractXxxTemplateState` | 从旧存档提取模板状态（迁移用） | `wuxiaState.ts` → `提取武侠模板状态` |
| `applyXxxTemplateState` | 将模板状态恢复到运行时状态 | `wuxiaState.ts` → `应用武侠模板状态到运行态` |

### Step 4: 注册到系统

编辑 `worldTemplates/index.ts`：

```typescript
// 1. 导入模板定义
import { 你的模板WorldTemplate } from './你的模板ID';

// 2. 添加到列表
export const worldTemplateList: WorldTemplateDefinition[] = [
  baseWorldTemplate,
  wuxiaWorldTemplate,
  modernWorldTemplate,
  你的模板WorldTemplate  // 新增
];

// 3. 添加到注册表
export const worldTemplateRegistry: Record<WorldTemplateId, WorldTemplateDefinition> = {
  base: baseWorldTemplate,
  wuxia: wuxiaWorldTemplate,
  modern: modernWorldTemplate,
  你的模板ID: 你的模板WorldTemplate  // 新增
};

// 4. 更新 normalizeWorldTemplateId（如果新 ID 不在现有三个中）
export const normalizeWorldTemplateId = (id?: string | null): WorldTemplateId => (
  id === 'wuxia' || id === 'base' || id === 'modern' || id === '你的模板ID'
    ? id
    : DEFAULT_WORLD_TEMPLATE_ID
);
```

如果需要在新游戏向导中显示此模板，需要同步修改 `components/features/NewGame/NewGameWizard.tsx` 和 `MobileNewGameWizard.tsx` 中的模板选择 UI。

### Step 5: （可选）创建专属面板

如果模板需要新的 UI 面板（不属于现有 `WorldTemplatePanelId` 的范畴）：

1. 在 `types.ts` 的 `WorldTemplatePanelId` 中添加新面板 ID
2. 在 `worldTemplates/你的模板ID/panels/` 下创建面板组件
3. 在 `App.tsx` 中根据 `enabledPanels` 条件渲染新面板
4. 在 `RightPanel.tsx` 和 `MobileQuickMenu.tsx` 中添加对应的面板入口

### Step 6: 构建验证

```bash
npx tsc --noEmit  # 确保无类型错误
npm run build     # 确保构建通过
```

---

## 6. 提示词系统

### 6.1 通用提示词 vs 模板专属提示词

- **通用提示词池**（`prompts/` 目录）包含所有世界观共用的提示词（写作规范、COT 推理、世界书注入等）。
- **模板专属提示词**通过 `WorldTemplateDefinition.promptIds` 声明，只在该模板激活时生效。

### 6.2 promptIds 的工作机制

`promptRuntime.ts` 中的 `构建运行时提示词池` 函数：

```typescript
const WUXIA_TEMPLATE_PROMPT_IDS = new Set<string>(wuxiaPromptIds);

if (activeTemplateId !== 'wuxia') {
  effectivePromptPool = effectivePromptPool.filter(
    (item) => !WUXIA_TEMPLATE_PROMPT_IDS.has(item.id)
  );
}
```

当前行为：只有 `wuxia` 模板保留完整的武侠提示词。任何非 wuxia 模板（base、modern 以及未来新增模板）会自动过滤掉 `wuxia/prompts.ts` 中列出的所有提示词 ID，包括：
- `core_realm`（境界相关）
- `core_cot_combat`（战斗 COT）
- `stat_combat`、`stat_cultivation`、`stat_drop`、`stat_exp`、`stat_item`、`stat_item_weight_ref`、`stat_kungfu`
- `diff_check_*`、`diff_game_*`、`diff_phys_*` 系列难度提示词

如需让新模板拥有自己的专属提示词过滤逻辑，需要修改 `promptRuntime.ts` 中的过滤条件。

### 6.3 templateAwareGameConfig

`systemPromptBuilder.ts` 中的上下文构建逻辑：

```typescript
const activeTemplateId = normalizeWorldTemplateId(statePayload?.templateId);
const templateAwareGameConfig = activeTemplateId === 'wuxia'
  ? normalizedGameConfig
  : { ...normalizedGameConfig, 启用修炼体系: false };
```

这意味着：
- **仅 wuxia 模板**保留 `启用修炼体系` 的原始设置
- **所有其他模板**强制 `启用修炼体系: false`，从而在 AI 上下文中裁剪掉功法、境界、修炼等专属数据

### 6.4 提示词组合流程

```
1. 加载通用提示词池 (prompts/ 目录)
2. 应用 templateAwareGameConfig（非 wuxia 关闭修炼体系）
3. 过滤模板专属提示词（非 wuxia 移除 WUXIA_TEMPLATE_PROMPT_IDS）
4. 替换或注入剧情 COT 提示词
5. 处理功能开关（禁用修炼体系时移除 core_realm/stat_kungfu/stat_cultivation）
6. 渲染变量 (${playerName})
7. 组装最终系统提示词
```

---

## 7. 面板系统

### 7.1 enabledPanels 如何控制 UI

**App.tsx** 中读取模板配置并传递给 UI 组件：

```typescript
const currentTemplate = React.useMemo(
  () => getWorldTemplate(state.templateId),
  [state.templateId]
);
const enabledPanels = currentTemplate.enabledPanels;
```

**RightPanel.tsx** 接收 `enabledPanels` 并根据白名单控制面板入口可见性：

```typescript
const enabledPanelSet = React.useMemo(
  () => new Set<WorldTemplatePanelId>(enabledPanels || []),
  [enabledPanels]
);
const panelAllowed = React.useCallback(
  (panel: WorldTemplatePanelId) => !enabledPanels || enabledPanelSet.has(panel),
  [enabledPanelSet, enabledPanels]
);
```

**MobileQuickMenu.tsx** 同理，过滤菜单项时检查 `panelAllowed(item.panel)`。

### 7.2 完整面板 ID 对照表

| 面板 ID | 通用/武侠 | 对应 UI 组件 (桌面端) | 对应 UI 组件 (移动端) |
|---------|----------|---------------------|---------------------|
| `character` | 通用 | RightPanel CharacterTab | MobileQuickMenu → CharacterModal |
| `inventory` | 通用 | RightPanel InventoryTab | MobileQuickMenu → InventoryModal |
| `equipment` | 武侠专属 | RightPanel → EquipmentModal | MobileQuickMenu → EquipmentModal |
| `battle` | 武侠专属 | RightPanel → BattleModal | MobileQuickMenu → MobileBattleModal |
| `team` | 武侠专属 | RightPanel → TeamModal | MobileQuickMenu → MobileTeamModal |
| `social` | 通用 | RightPanel SocialTab | MobileQuickMenu → SocialModal |
| `kungfu` | 武侠专属 | RightPanel → KungfuModal | MobileQuickMenu → MobileKungfuModal |
| `world` | 通用 | RightPanel WorldTab | MobileQuickMenu → WorldModal |
| `map` | 通用 | RightPanel MapTab | MobileQuickMenu → MapModal |
| `sect` | 武侠专属 | RightPanel → SectModal | MobileQuickMenu → MobileSect |
| `task` | 通用 | RightPanel TaskTab | MobileQuickMenu → TaskModal |
| `agreement` | 通用 | RightPanel AgreementTab | MobileQuickMenu → AgreementModal |
| `story` | 通用 | RightPanel StoryTab | MobileQuickMenu → StoryModal |
| `heroinePlan` | 通用 | RightPanel HeroinePlanTab | MobileQuickMenu → HeroinePlanModal |
| `memory` | 通用 | RightPanel MemoryTab | MobileQuickMenu 中整合 |
| `imageManager` | 通用 | RightPanel → ImageManagerModal | MobileQuickMenu 中整合 |
| `novelDecomposition` | 通用 | RightPanel → NovelDecomposition | MobileQuickMenu 中整合 |
| `save` | 通用 | RightPanel → SaveModal | MobileQuickMenu → SaveModal |
| `load` | 通用 | RightPanel → LoadModal | MobileQuickMenu → LoadModal |
| `settings` | 通用 | RightPanel → SettingsModal | MobileQuickMenu → SettingsModal |

### 7.3 如何添加新面板类型

1. 在 `types.ts` 的 `WorldTemplatePanelId` 中添加新 ID。
2. 创建面板 UI 组件。
3. 在 `App.tsx` 中根据 `isPanelEnabled('新面板ID')` 条件渲染。
4. 在 `RightPanel.tsx` 的接口中添加对应的 `enable*` prop，并在面板入口点使用 `panelAllowed` 控制。
5. 在 `MobileQuickMenu.tsx` 的 `MENU_CONFIG` 数组中添加新的菜单项，关联 `panel`。
6. 在各世界模板的 `enabledPanels` 中决定是否启用。

---

## 8. 模板状态管理

### 8.1 defaultTemplateState 结构约定

```typescript
// 命名空间：templateState.<templateId>
{
  wuxia: { /* 武侠专属状态 */ },
  modern: { /* 现代专属状态 */ },
  // 未来模板同理
}
```

状态在以下两个位置初始化：
- `hooks/useGameState.ts`：`setTemplateState(createDefaultTemplateState(DEFAULT_WORLD_TEMPLATE_ID))`
- `hooks/useGame/sessionLifecycleWorkflow.ts`：开局时调用 `createDefaultTemplateState(normalizeWorldTemplateId(worldConfig.templateId))`

### 8.2 状态辅助函数规范

| 函数 | 签名约定 | 职责 |
|------|---------|------|
| `build` | `(state: RuntimeState, prevTemplateState?: Record) => TemplateState` | 从运行时状态提取模板专属快照，保留已有模板状态 |
| `merge` | `(templateState: Record \| undefined, runtimeState?: RuntimeState) => Record` | 将 build 结果合并到存档的 templateState |
| `extract` | `(save: 存档结构) => Partial<TemplateState>` | 从旧存档迁移提取（回退到旧字段） |
| `apply` | `(base: RuntimeState, templateState: Partial<TemplateState>) => RuntimeState` | 将模板状态恢复到运行时 |

### 8.3 存档兼容策略

旧存档（`templateId` 字段缺失或为旧值）的处理逻辑在 `saveCoordinator.ts` 的 `执行读取存档` 函数中：

```typescript
const LEGACY_WORLD_TEMPLATE_ID: WorldTemplateId = 'wuxia';

// 旧存档无 templateId → 自动识别为 wuxia
const nextTemplateId = save.templateId
  ? normalizeWorldTemplateId(save.templateId)
  : LEGACY_WORLD_TEMPLATE_ID;
```

存档写入时（`构建存档结构`），模板状态合并逻辑：

```typescript
const normalizedTemplateId = normalizeWorldTemplateId(currentState.templateId);

const templateStateSource = normalizedTemplateId === 'wuxia'
  ? 合并武侠模板状态(snapshot?.templateState || currentState.templateState, runtimeWuxiaState)
  : normalizedTemplateId === 'modern'
  ? mergeModernTemplateState(snapshot?.templateState || currentState.templateState)
  : (snapshot?.templateState || currentState.templateState || createDefaultTemplateState(normalizedTemplateId));
```

### 8.4 通用角色/世界存档的 strip 逻辑

`wuxiaState.ts` 提供了两个工具函数用于生成跨模板兼容的角色和世界数据：

- **`创建通用角色存档`**：剥离武侠专属字段（装备设为 `'无'`、功法列表清空、境界重置、门派标识置空等）
- **`创建通用世界存档`**：剥离江湖史册等武侠专属世界字段

这两个函数在 `saveCoordinator.ts` 的 `构建存档结构` 中调用，确保存档在模板间迁移时数据清洁。

---

## 9. 迁移规范

### 9.1 旧存档字段提取规则

当读取无 `templateId` 的旧存档时，需要从旧字段中提取模板状态。参考 `wuxiaState.ts` 的 `提取武侠模板状态`：

```typescript
export const 提取武侠模板状态 = (save: 存档结构): Partial<WuxiaTemplateState> => {
  const templateState = isObject(save.templateState) ? save.templateState : {};
  const existingWuxia = isObject(templateState.wuxia) ? templateState.wuxia : {};
  return {
    ...existingWuxia,
    // 优先使用 templateState 中已有数据，否则回退到旧存档字段
    equipment: existingWuxia.equipment ?? save.角色数据?.装备,
    inventory: existingWuxia.inventory ?? save.角色数据?.物品列表,
    // ... 其他字段同理
  };
};
```

**规则：**
- `templateState.<templateId>` 中已有数据优先（`existingWuxia.xxx ??`）
- 缺失时回退到存档的顶层字段（`save.角色数据?.装备`）
- 数组字段（team、inventory 等）需检查 `Array.isArray()` 再覆盖

### 9.2 迁移函数签名约定

| 函数 | 输入 | 输出 | 使用时机 |
|------|------|------|---------|
| `extract` | `存档结构`（旧存档） | `Partial<TemplateState>` | 读旧存档时 |
| `apply` | `RuntimeState` + `Partial<TemplateState>` | `RuntimeState` | 恢复运行时态 |
| `build` | `RuntimeState` + `prevTemplateState?` | `TemplateState` | 每次存盘时构建 |
| `merge` | `templateState` + `RuntimeState?` | `Record<string, unknown>` | 合并到存档结构 |

### 9.3 创建通用角色/世界存档的 strip 逻辑

添加新模板时，如果该模板添加了新字段到角色或世界数据结构，应在存档写入前剥离这些字段，以保持跨模板兼容：

- 在 `saveCoordinator.ts` 的 `构建存档结构` 中调用
- 保存的角色和世界数据应为"通用版本"（通过 `创建通用角色存档` / `创建通用世界存档`）
- 模板专属数据仅保留在 `templateState` 中

---

## 10. 测试 Checklist

模板创建完成后，逐项验证以下内容：

### 类型与注册
- [ ] `types.ts` 的 `WorldTemplateId` 已包含新 ID
- [ ] `index.ts` 的 `worldTemplateList` 和 `worldTemplateRegistry` 已注册新模板
- [ ] `normalizeWorldTemplateId` 支持新 ID（不会错误回退到 DEFAULT）
- [ ] 模板目录包含 `index.ts` / `prompts.ts` / `schema.ts` 三个必要文件

### 面板配置
- [ ] `enabledPanels` 不包含武侠面板（`equipment`、`battle`、`team`、`kungfu`、`sect`），除非模板本身就是武侠变体
- [ ] `enabledPanels` 始终包含 `save`、`load`、`settings`
- [ ] `defaultTemplateState` 使用 `{ 模板ID: {...} }` 命名空间

### 编译与构建
- [ ] `npx tsc --noEmit` 无新增类型错误
- [ ] `npm run build` 构建通过

### 面板行为
- [ ] base 模板不显示武侠面板（装备、战斗、队伍、功法、门派）
- [ ] wuxia 模板显示全部面板（包括所有武侠面板）
- [ ] 新模板不显示武侠面板（如果新模板不是武侠类型）
- [ ] 切换模板后面板可见性正确更新

### AI 上下文
- [ ] 非 wuxia 模板的 AI 系统提示词不含武侠专属规则（`启用修炼体系` 为 `false`）
- [ ] 非 wuxia 模板的角色/世界上下文已裁剪修炼体系数据
- [ ] 非 wuxia 模板的提示词池已过滤 `WUXIA_TEMPLATE_PROMPT_IDS`

### 存档兼容
- [ ] 新开局写入正确的 `templateId`
- [ ] 存档文件中 `templateState` 结构正确（含模板命名空间）
- [ ] 旧存档（无 `templateId` 字段）自动识别为 wuxia
- [ ] 旧 wuxia 存档被正确迁移（`templateState.wuxia` 从旧字段填充）
- [ ] 从 wuxia 切换到新模板（或反之）不会导致数据污染
- [ ] 加载存档后面板正确反映存档的模板（而非默认模板）

---

## 11. 验收标准

每个新模板必须满足以下标准：

1. **零侵入**：不修改 `App.tsx` 的通用渲染逻辑，不修改 `RightPanel.tsx` 的面板路由架构，不修改 `promptRuntime.ts` 的通用提示词过滤逻辑（除非添加了与 wuxia 同级的独立过滤）。
2. **面板白名单正确**：`enabledPanels` 仅包含该模板需要且实际可用的面板 ID。
3. **类型安全**：所有新类型在 `types.ts` 或 `schema.ts` 中定义，`tsc --noEmit` 零错误。
4. **存档双向兼容**：该模板的存档可被正确读回，且旧版存档不会因模板切换而损坏。
5. **状态命名空间隔离**：`defaultTemplateState` 使用模板 ID 作为顶层键。
6. **AI 上下文纯净**：非武侠模板不向 AI 发送任何修炼体系相关信息。
7. **UI 无残影**：切换模板后面板立即刷新，不会出现不应该出现的面板入口。
8. **提示词池正确**：模板专属提示词通过 `promptIds` 声明，在 `promptRuntime.ts` 中有对应的过滤逻辑（如果需要过滤）。

---

## 附录 A. 现有模板对照表

| 模板 ID | 名称 | 类型 | 面板数 | 状态命名空间 | 专属面板 | 专属提示词 |
|---------|------|------|--------|------------|---------|-----------|
| `base` | Base Narrative | general | 15 | 无 | 无 | 无 |
| `wuxia` | Wuxia Cultivation | wuxia | 20 | `wuxia` | 9个 (装备/战斗/队伍/功法/门派及移动端) | 25个 (core_realm/cot_combat/stat_*/diff_*) |
| `modern` | 现代都市 | modern | 15 | `modern` | 无 | 无 (空数组) |

---

## 附录 B. 系统文件索引

### 模板核心文件
| 文件路径 | 用途 |
|---------|------|
| `worldTemplates/types.ts` | 类型定义：WorldTemplateId、WorldTemplatePanelId、WorldTemplateDefinition |
| `worldTemplates/index.ts` | 注册表、查询函数、normalize、createDefaultState |
| `worldTemplates/base.ts` | base 通用叙事模板定义 |
| `worldTemplates/wuxia.ts` | wuxia 武侠模板定义 |
| `worldTemplates/wuxiaState.ts` | 武侠状态辅助函数（build/merge/extract/apply + 通用角色/世界创建） |
| `worldTemplates/modernState.ts` | 现代模板状态辅助函数（build/merge） |
| `worldTemplates/wuxia/prompts.ts` | 武侠专属提示词 ID 和组 |
| `worldTemplates/modern/index.ts` | 现代都市模板定义 |
| `worldTemplates/modern/prompts.ts` | 现代模板提示词（当前为空） |
| `worldTemplates/modern/schema.ts` | 现代模板状态类型定义 |

### 模板面板文件
| 文件路径 | 用途 |
|---------|------|
| `worldTemplates/wuxia/panels/BattleModal.tsx` | 战斗面板（桌面端） |
| `worldTemplates/wuxia/panels/EquipmentModal.tsx` | 装备面板（桌面端） |
| `worldTemplates/wuxia/panels/KungfuModal.tsx` | 功法面板（桌面端） |
| `worldTemplates/wuxia/panels/TeamModal.tsx` | 队伍面板（桌面端） |
| `worldTemplates/wuxia/panels/SectModal.tsx` | 门派面板（桌面端） |
| `worldTemplates/wuxia/panels/MobileBattleModal.tsx` | 战斗面板（移动端） |
| `worldTemplates/wuxia/panels/MobileKungfuModal.tsx` | 功法面板（移动端） |
| `worldTemplates/wuxia/panels/MobileTeamModal.tsx` | 队伍面板（移动端） |
| `worldTemplates/wuxia/panels/MobileSect.tsx` | 门派面板（移动端） |

### 应用层集成文件
| 文件路径 | 用途 |
|---------|------|
| `App.tsx` | 读取模板配置、传递 enabledPanels 给布局组件 |
| `components/layout/RightPanel.tsx` | 桌面端右面板，根据 enabledPanels 控制入口可见性 |
| `components/layout/MobileQuickMenu.tsx` | 移动端快捷菜单，根据 enabledPanels 过滤菜单项 |
| `components/features/NewGame/NewGameWizard.tsx` | 新游戏向导，模板选择 UI |
| `components/features/NewGame/mobile/MobileNewGameWizard.tsx` | 移动端新游戏向导 |

### 运行时系统文件
| 文件路径 | 用途 |
|---------|------|
| `hooks/useGame/systemPromptBuilder.ts` | 系统提示词构建，templateAwareGameConfig + 提示词池过滤 |
| `hooks/useGame/promptRuntime.ts` | 运行时提示词池构建，WUXIA_TEMPLATE_PROMPT_IDS 过滤 |
| `hooks/useGame/saveCoordinator.ts` | 存档读写协调，模板状态合并、旧存档迁移、extract/apply |
| `hooks/useGame/sessionLifecycleWorkflow.ts` | 会话生命周期，开局时设置 templateId 和 templateState |
| `hooks/useGameState.ts` | 全局状态管理，templateId 和 templateState 的 useState |
| `hooks/useGame.ts` | useGame 主 hook，传递 templateId/templateState 给子模块 |
| `models/system.ts` | 存档结构定义 (存档结构.templateId, .templateState) |
