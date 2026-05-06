# 多世界观模板化第一阶段实施计划

## 目标

将项目从默认武侠叙事工作台改造成可支持多世界观模板的叙事平台第一阶段。

第一阶段不删除旧武侠代码，只新增模板注册层，并让主入口根据当前模板启用/隐藏功能面板。

## 目标行为

- 默认模板为 `base`。
- `base` 只显示通用叙事核心功能：
  - 角色
  - 背包
  - 社交
  - 世界
  - 地图
  - 任务
  - 约定
  - 剧情
  - 女主规划，受现有游戏设置开关控制
  - 记忆
  - 图册
  - 小说拆分
  - 存档
  - 读档
  - 设置
- `wuxia` 保留旧武侠扩展功能：
  - 装备
  - 战斗
  - 队伍
  - 功法
  - 门派
  - 以及原有武侠提示词/境界/功法/门派相关能力
- 旧存档没有 `templateId` 时，按 `wuxia` 处理，保证旧功能不丢。
- 新建游戏默认选择 `base`，但新游戏向导允许选择 `base` 或 `wuxia`。
- 构建必须通过：`npm.cmd run build`。

## 新增模块

新增目录：

```text
worldTemplates/
```

建议新增文件：

```text
worldTemplates/types.ts
worldTemplates/index.ts
worldTemplates/base.ts
worldTemplates/wuxia.ts
```

### 模板类型建议

```ts
export type WorldTemplateId = 'base' | 'wuxia';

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
  id: WorldTemplateId;
  name: string;
  description: string;
  genre: string;
  enabledPanels: WorldTemplatePanelId[];
  defaultTemplateState: Record<string, unknown>;
}
```

### 注册 API 建议

```ts
export const DEFAULT_WORLD_TEMPLATE_ID: WorldTemplateId = 'base';
export const LEGACY_WORLD_TEMPLATE_ID: WorldTemplateId = 'wuxia';

export const 获取世界模板 = (id?: string): WorldTemplateDefinition => ...
export const 规范化世界模板ID = (id?: string): WorldTemplateId => ...
export const 世界模板是否启用面板 = (id: string | undefined, panel: WorldTemplatePanelId): boolean => ...
export const 创建默认模板扩展状态 = (id?: string): Record<string, unknown> => ...
```

## 需要修改的关键文件

### `models/system.ts`

给 `WorldGenConfig` 增加：

```ts
templateId?: WorldTemplateId;
```

给 `存档结构` 增加：

```ts
templateId?: WorldTemplateId;
templateState?: Record<string, unknown>;
```

注意：如果不想在 `models/system.ts` 直接 import `worldTemplates/types.ts`，也可以先使用字符串联合类型或 `string`，但推荐导入类型。

### `hooks/useGameState.ts`

新增状态：

```ts
const [templateId, setTemplateId] = useState<WorldTemplateId>(DEFAULT_WORLD_TEMPLATE_ID);
const [templateState, setTemplateState] = useState<Record<string, unknown>>(
  () => 创建默认模板扩展状态(DEFAULT_WORLD_TEMPLATE_ID)
);
```

返回对象中加入：

```ts
templateId, setTemplateId,
templateState, setTemplateState,
```

默认新项目主入口为 `base`。

### `components/layout/RightPanel.tsx`

新增 prop：

```ts
enabledPanels?: WorldTemplatePanelId[];
```

构造 `MENU_ITEMS` 时，按 panel id 过滤。

建议每个菜单项加 `panel` 字段：

```ts
{ panel: 'battle', label: '战斗', action: onOpenBattle, color: 'primary' }
```

过滤：

```ts
const enabledPanelSet = new Set(enabledPanels);
const visibleMenuItems = MENU_ITEMS.filter(item => enabledPanelSet.has(item.panel));
```

系统项也可以按 `save/load/settings` 过滤，但默认这三个模板都启用。

### `components/layout/MobileQuickMenu.tsx`

新增 prop：

```ts
enabledPanels?: WorldTemplatePanelId[];
```

将 `PRIMARY_MENUS` 和 `allMenus` 改成从带 panel id 的配置生成。

`base` 模板下，移动端主快捷栏不能继续固定显示战斗/装备。

推荐 `base` 移动端主快捷栏：

```text
角色 / 背包 / 社交 / 世界 / 剧情
```

`wuxia` 可继续保留：

```text
角色 / 战斗 / 装备 / 背包 / 社交
```

### `App.tsx`

导入：

```ts
import { 获取世界模板, 世界模板是否启用面板 } from './worldTemplates';
```

计算：

```ts
const currentTemplate = React.useMemo(() => 获取世界模板(state.templateId), [state.templateId]);
const enabledPanels = currentTemplate.enabledPanels;
const isPanelEnabled = React.useCallback(
  (panel) => 世界模板是否启用面板(state.templateId, panel),
  [state.templateId]
);
```

所有打开武侠专属面板的函数要 guard：

```ts
const openBattle = React.useCallback(() => {
  if (!isPanelEnabled('battle')) return;
  setters.setShowBattle(true);
}, [isPanelEnabled, setters]);
```

类似处理：

- equipment
- battle
- team
- kungfu
- sect

渲染 Modal 时也要加模板判断：

```tsx
{isPanelEnabled('equipment') && state.showEquipment && (...)}
```

`activeMobileWindow` 中也要避免模板未启用时显示这些窗口。

传给：

```tsx
<RightPanel enabledPanels={enabledPanels} ... />
<MobileQuickMenu enabledPanels={enabledPanels} ... />
```

新游戏向导：

```tsx
<NewGameWizard currentTemplateId={state.templateId} onTemplateChange={state.setTemplateId} ... />
```

或让新游戏向导内部自己选模板，最后通过 `worldConfig.templateId` 传给 `handleGenerateWorld`。

推荐后一种，改动链路更集中。

### `components/features/NewGame/NewGameWizard.tsx`

导入模板列表：

```ts
import { 世界模板列表, DEFAULT_WORLD_TEMPLATE_ID } from '../../../worldTemplates';
import type { WorldTemplateId } from '../../../worldTemplates/types';
```

新增 state：

```ts
const [selectedTemplateId, setSelectedTemplateId] = useState<WorldTemplateId>(DEFAULT_WORLD_TEMPLATE_ID);
```

在世界配置第一步加入模板选择控件。

生成时把模板写进 worldConfig：

```ts
const effectiveWorldConfig = {
  ...(preset ? { ...worldConfig, ...preset.worldConfig } : worldConfig),
  templateId: selectedTemplateId
};
```

摘要页显示当前模板。

### `components/features/NewGame/mobile/MobileNewGameWizard.tsx`

同桌面版。

### `hooks/useGame/sessionLifecycleWorkflow.ts`

依赖类型中增加：

```ts
templateId: WorldTemplateId;
templateState: Record<string, unknown>;
setTemplateId: (value: WorldTemplateId) => void;
setTemplateState: (value: Record<string, unknown>) => void;
```

`handleStartNewGameWizard` 中重置为默认模板：

```ts
deps.setTemplateId(DEFAULT_WORLD_TEMPLATE_ID);
deps.setTemplateState(创建默认模板扩展状态(DEFAULT_WORLD_TEMPLATE_ID));
```

`handleGenerateWorld` 中读取：

```ts
const nextTemplateId = 规范化世界模板ID(worldConfig.templateId);
deps.setTemplateId(nextTemplateId);
deps.setTemplateState(创建默认模板扩展状态(nextTemplateId));
```

快速重开时要保留最近开局配置里的模板。

### `hooks/useGame.ts`

从 `useGameState()` 解构：

```ts
templateId, setTemplateId,
templateState, setTemplateState,
```

传给：

- `创建存读档工作流`
- `创建会话生命周期工作流`

`state` 本身已经返回 `gameState`，只要 `useGameState` 返回新字段，`App` 可直接读。

### `hooks/useGame/saveCoordinator.ts`

当前状态类型新增：

```ts
templateId: WorldTemplateId;
templateState: Record<string, unknown>;
```

依赖新增：

```ts
setTemplateId: (value: WorldTemplateId) => void;
setTemplateState: (value: Record<string, unknown>) => void;
```

创建存档时写入：

```ts
templateId: 规范化世界模板ID(currentState.templateId),
templateState: deps.深拷贝(currentState.templateState || 创建默认模板扩展状态(currentState.templateId)),
```

读取存档时：

```ts
const nextTemplateId = save.templateId
  ? 规范化世界模板ID(save.templateId)
  : LEGACY_WORLD_TEMPLATE_ID;

deps.setTemplateId(nextTemplateId);
deps.setTemplateState({
  ...创建默认模板扩展状态(nextTemplateId),
  ...(save.templateState && typeof save.templateState === 'object' ? deps.深拷贝(save.templateState) : {})
});
```

旧存档无 `templateId` 默认 `wuxia`。

### `hooks/useGame/saveLoad/saveLoadWorkflow.ts`

依赖中新增：

```ts
templateId
templateState
setTemplateId
setTemplateState
```

构建当前状态和协调依赖时传下去。

## 提示词拆分

第一阶段只做结构预留，不强行拆 `prompts/core`。

如果时间允许，可在 `worldTemplates/wuxia.ts` 中声明：

```ts
promptGroups: ['realm', 'kungfu', 'sect', 'battle']
```

但不要在第一阶段重写 `systemPromptBuilder.ts`，避免引发主剧情链路回归。

## AI 命令协议

第一阶段先不重写 `responseCommandProcessor.ts`。

只在类型和存档里预留：

```ts
templateState
```

第二阶段再支持：

```text
gameState.templateState.<module>
```

## 验证步骤

1. 运行构建：

```powershell
npm.cmd run build
```

2. 检查 `base` 模板：

- 新游戏默认模板为 `base`。
- 桌面右侧栏不显示：
  - 战斗
  - 装备
  - 队伍
  - 功法
  - 门派
- 移动端快捷菜单不显示上述武侠专属面板。

3. 检查 `wuxia` 模板：

- 新游戏选择 `wuxia` 后，旧武侠面板仍显示。
- 功法仍受原有 `gameConfig.启用修炼体系` 开关控制。

4. 检查旧存档兼容：

- 没有 `templateId` 的存档读取后应进入 `wuxia`。
- 有 `templateId` 的存档按自身模板恢复。

## 实施边界

本阶段不要做：

- 不删除旧武侠组件。
- 不移动巨型组件目录。
- 不大规模重写提示词。
- 不重写 AI 命令协议。
- 不把所有武侠字段立刻迁入 `templateState`。

本阶段要完成：

- 模板注册层。
- 模板选择。
- 菜单过滤。
- 新状态字段。
- 存档兼容骨架。
- 构建通过。
