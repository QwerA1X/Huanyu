# 多世界观模板化改造完整方案

## 1. 背景与目标

当前项目由 `MikuLXK/MoRanJiangHu` 魔改而来，原始定位是武侠世界观的 AI 叙事工作台。项目内保留了大量武侠专属能力，例如装备、战斗、队伍、功法、门派、境界、江湖规则、门派任务等。

新的目标不是继续维护一个武侠专用项目，而是将它改造成一个通用化的“多世界观 AI 叙事模板平台”。用户可以选择不同世界观模板，例如通用、现代、奇幻、科幻、校园、悬疑、克苏鲁等。每个模板可以拥有自己的角色字段、世界状态、提示词规则、功能面板和扩展状态。

本方案的核心原则是：

- 不在第一阶段直接删除武侠旧代码。
- 先抽象通用叙事内核。
- 将武侠专属系统迁移为 `wuxia` 模板扩展。
- 主应用只识别通用协议，不再默认假设游戏一定是武侠世界观。
- 后续新增世界观必须通过模板注册机制完成，避免复制一套主应用逻辑。

## 2. 改造总览

最终项目应分为三层：

```text
通用应用层
  负责路由、布局、聊天、AI 请求、存档、设置、新游戏流程、基础 UI。

通用叙事内核
  负责角色、NPC、地点、事件、物品、关系、记忆、剧情、世界书、世界变量。

世界观模板层
  负责模板声明、模板状态、模板提示词、模板专属面板、模板迁移逻辑。
```

建议最终目录结构：

```text
worldTemplates/
  types.ts
  registry.ts
  base/
    index.ts
    prompts.ts
    schema.ts
  wuxia/
    index.ts
    prompts.ts
    schema.ts
    migration.ts
    panels/
      EquipmentPanel.tsx
      BattlePanel.tsx
      TeamPanel.tsx
      KungfuPanel.tsx
      SectPanel.tsx
  modern/
    index.ts
    prompts.ts
    schema.ts

components/features/
  Chat/
  Character/
  WorldBook/
  Memory/
  Story/
  SaveLoad/
  Settings/
```

第一阶段不要求立即完成目录重组。第一阶段只需要建立模板注册和面板开关能力，让 `base` 模板可以隐藏武侠面板，让 `wuxia` 模板可以继续使用旧功能。

## 3. 通用核心与模板扩展边界

### 3.1 通用核心保留内容

以下内容应作为主应用长期保留能力：

- 聊天区
- AI 请求与响应处理
- API 配置
- 提示词池基础框架
- 世界书
- 记忆系统
- 存档与读档
- 设置中心框架
- 新游戏向导框架
- 角色基础信息
- NPC / 社交基础信息
- 地点、事件、物品、关系
- 剧情规划
- 小说拆分
- 图像生成与图册
- 移动端基础布局
- 桌面端主布局

这些模块不应该依赖“功法、门派、境界、江湖”等概念。

### 3.2 武侠模板扩展内容

以下内容应迁移为 `wuxia` 模板扩展，而不是主应用默认能力：

- 装备面板
- 战斗面板
- 队伍面板
- 功法面板
- 门派面板
- 境界系统
- 功法系统
- 门派任务
- 江湖声望
- 武侠数值规则
- 武侠专属提示词
- 武侠专属 AI 命令
- 武侠旧存档迁移逻辑

### 3.3 新世界观模板应包含的声明

每个模板至少需要声明：

```ts
type WorldTemplate = {
  id: string;
  name: string;
  description: string;
  genre: string;
  enabledPanels: string[];
  defaultCharacterFields?: Record<string, unknown>;
  defaultWorldState?: Record<string, unknown>;
  defaultTemplateState?: Record<string, unknown>;
  promptPacks?: string[];
  aiCommandNamespaces?: string[];
};
```

后续可以扩展：

- `panelComponents`
- `schema`
- `migration`
- `validators`
- `starterPresets`
- `recommendedModels`
- `theme`
- `icons`

## 4. 状态结构目标

### 4.1 当前问题

当前主状态中混入了大量武侠专属字段。这样会导致：

- 通用模板也天然带着武侠语义。
- 新模板会被迫兼容不需要的字段。
- AI 命令协议难以区分通用状态和模板状态。
- 存档结构越来越臃肿。
- UI 面板难以按世界观隐藏。

### 4.2 目标结构

主状态应逐步调整为：

```ts
type GameState = {
  templateId: WorldTemplateId;
  coreState: {
    character: CharacterState;
    npcs: NPCState;
    world: WorldState;
    social: SocialState;
    story: StoryState;
    memory: MemoryState;
    inventory?: GenericInventoryState;
  };
  templateState: {
    [templateId: string]: Record<string, unknown>;
  };
};
```

为了减少一次性重构风险，可以先不引入完整的 `coreState` 包裹，而是在现有结构中增加：

```ts
templateId: 'base' | 'wuxia' | string;
templateState: Record<string, unknown>;
```

然后逐步把武侠字段迁入：

```ts
templateState: {
  wuxia: {
    equipment,
    battle,
    team,
    kungfu,
    sect,
    realm,
    jianghu
  }
}
```

## 5. 存档结构目标

### 5.1 新存档字段

存档应新增：

```ts
templateId?: string;
templateState?: Record<string, unknown>;
```

### 5.2 旧存档兼容策略

旧存档没有 `templateId` 时，默认按 `wuxia` 处理。

迁移规则：

```ts
if (!save.templateId) {
  save.templateId = 'wuxia';
}

if (!save.templateState) {
  save.templateState = {};
}

save.templateState.wuxia = {
  equipment: save.equipment,
  battle: save.battle,
  team: save.team,
  kungfu: save.kungfu,
  sect: save.sect,
  realm: save.realm,
  jianghu: save.jianghu
};
```

第一阶段可以只写入 `templateId` 和 `templateState`，不强制搬迁所有旧字段。第二阶段再做真实状态迁移。

## 6. AI 命令协议目标

### 6.1 通用命令

主应用继续支持通用状态更新：

```text
gameState.character
gameState.world
gameState.social
gameState.story
gameState.memory
gameState.items
gameState.locations
gameState.events
gameState.relations
```

### 6.2 模板专属命令

模板专属命令必须进入：

```text
gameState.templateState.<templateId>.<module>
```

例如武侠：

```text
gameState.templateState.wuxia.equipment
gameState.templateState.wuxia.battle
gameState.templateState.wuxia.kungfu
gameState.templateState.wuxia.sect
```

这样可以避免未来现代、科幻、奇幻模板被武侠字段污染。

## 7. 提示词系统目标

### 7.1 通用提示词

通用提示词只保留：

- 叙事推进规则
- 角色一致性
- NPC 行为
- 世界书引用
- 记忆引用
- 剧情规划
- 输出格式
- 通用状态更新协议

不应出现：

- 江湖
- 门派
- 境界
- 功法
- 灵根
- 武学品阶
- 战斗招式

除非当前模板是 `wuxia`。

### 7.2 武侠提示词

武侠提示词迁入：

```text
worldTemplates/wuxia/prompts.ts
```

包括：

- 江湖规则
- 境界规则
- 功法规则
- 门派规则
- 装备规则
- 战斗规则
- 武侠数值体系

### 7.3 运行时组合

最终提示词组合应为：

```ts
const prompt = composePrompt({
  corePrompts,
  templatePrompts: currentTemplate.promptPacks,
  userSettings,
  worldBook,
  memory,
  storyPlan
});
```

## 8. UI 面板目标

### 8.1 当前问题

`RightPanel`、`MobileQuickMenu`、`App.tsx` 中直接写死了大量功能入口。这样会导致：

- `base` 模板仍显示装备、战斗、功法、门派。
- 新模板无法按自己的能力声明面板。
- 面板开关散落在不同文件，维护成本高。

### 8.2 目标方案

模板声明：

```ts
enabledPanels: [
  'character',
  'social',
  'world',
  'story',
  'memory',
  'gallery',
  'novel-split'
]
```

武侠模板声明：

```ts
enabledPanels: [
  'character',
  'battle',
  'equipment',
  'inventory',
  'team',
  'social',
  'kungfu',
  'world',
  'map',
  'sect',
  'tasks',
  'appointments',
  'story',
  'plan',
  'memory',
  'gallery',
  'novel-split'
]
```

主应用只根据 `enabledPanels` 渲染入口。

### 8.3 桌面端验收

`base` 模板中不显示：

- 战斗
- 装备
- 队伍
- 功法
- 门派

`wuxia` 模板中继续显示这些旧入口。

### 8.4 移动端验收

`MobileQuickMenu` 中：

- `base` 模板不显示武侠入口。
- `wuxia` 模板显示武侠入口。
- 当前激活窗口如果不在模板允许列表中，应自动关闭或切换到安全默认面板。

## 9. 分阶段实施计划

## Phase 1：模板注册与面板开关

### 目标

建立模板注册机制，让应用可以区分 `base` 和 `wuxia`。

### 范围

- 新增 `worldTemplates/`
- 新增 `base` 模板
- 新增 `wuxia` 模板
- 新游戏向导增加模板选择
- 游戏状态增加 `templateId`
- 存档写入 `templateId`
- 旧存档默认识别为 `wuxia`
- `RightPanel` 根据模板过滤面板
- `MobileQuickMenu` 根据模板过滤入口
- `App.tsx` 根据模板控制弹窗与入口

### 不做

- 不真实删除武侠代码
- 不大规模移动目录
- 不重写 AI 命令协议
- 不完全迁移武侠状态
- 不拆提示词大文件

### 验收

- `npm.cmd run build` 通过。
- 新建 `base` 世界观，不显示武侠面板。
- 新建 `wuxia` 世界观，旧武侠面板仍可打开。
- 旧存档没有 `templateId` 时默认使用 `wuxia`。

## Phase 2：武侠状态迁移

### 目标

把武侠专属状态从主状态迁入 `templateState.wuxia`。

### 范围

- 梳理武侠专属状态字段。
- 新增 `wuxia` 默认状态。
- 更新 `useGameState`。
- 更新存档写入。
- 更新存档读取迁移。
- 更新武侠面板的数据来源。
- 更新相关状态更新函数。

### 推荐迁移顺序

1. `equipment`
2. `battle`
3. `team`
4. `kungfu`
5. `sect`
6. `realm`
7. `jianghu`

每迁移一个模块都要单独构建验证。

### 验收

- `base` 存档中不再写入武侠专属顶层字段。
- `wuxia` 存档中武侠字段进入 `templateState.wuxia`。
- 旧存档仍可读取。
- 武侠模板下旧面板可正常读取和更新数据。

## Phase 3：提示词拆分

### 目标

把通用叙事提示词和武侠规则提示词拆开。

### 范围

- 建立 `prompts/core`。
- 建立 `worldTemplates/wuxia/prompts`。
- 提示词组合器读取当前模板。
- AI 请求上下文注入当前模板提示词。
- `base` 模板不注入武侠规则。

### 验收

- `base` 模板上下文中不出现武侠专属规则。
- `wuxia` 模板上下文中保留武侠规则。
- AI 响应仍能更新通用状态。
- 武侠模板下 AI 仍能使用装备、功法、门派等扩展命令。

## Phase 4：UI 文件重组

### 目标

把武侠面板从主功能目录迁入 `worldTemplates/wuxia/panels` 或扩展目录。

### 范围

- 移动装备面板。
- 移动战斗面板。
- 移动队伍面板。
- 移动功法面板。
- 移动门派面板。
- 更新 import。
- 清理主 `components/features`。

### 验收

- 主功能目录只保留通用功能。
- 武侠功能集中在 `worldTemplates/wuxia`。
- 构建通过。
- UI 回归通过。

## Phase 5：新增非武侠样板模板

### 目标

新增一个非武侠模板，用来验证模板机制真的通用。

### 推荐模板

优先建议 `modern`。

原因：

- 不需要功法。
- 不需要门派。
- 不需要境界。
- 角色字段与武侠差异明显。
- 更容易暴露残留武侠耦合。

### `modern` 示例

```ts
const modernTemplate = {
  id: 'modern',
  name: '现代都市',
  genre: 'modern',
  enabledPanels: [
    'character',
    'social',
    'world',
    'story',
    'memory',
    'gallery',
    'novel-split'
  ],
  defaultCharacterFields: {
    occupation: '',
    socialRole: '',
    personalGoal: '',
    relationships: []
  },
  defaultWorldState: {
    city: '',
    era: 'contemporary',
    institutions: [],
    socialNetwork: []
  }
};
```

### 验收

- `modern` 模板不显示武侠面板。
- 新游戏流程能选择 `modern`。
- AI 上下文不包含武侠规则。
- 存档写入 `templateId: 'modern'`。
- 聊天、记忆、世界书、剧情规划正常。

## Phase 6：模板开发规范化

### 目标

为后续新增模板建立稳定规范。

### 范围

- 编写 `worldTemplates/README.md`。
- 编写模板开发指南。
- 定义模板 schema。
- 定义提示词包规范。
- 定义面板注册规范。
- 定义迁移函数规范。
- 定义测试 checklist。

### 验收

任何新模板至少提供：

- `index.ts`
- `schema.ts`
- `prompts.ts`
- `defaultState`
- `enabledPanels`
- 验收说明

## 10. 推荐任务拆分

### 第一批任务

- 创建模板类型和注册表。
- 创建 `base` / `wuxia` 模板。
- 新游戏向导支持模板选择。
- `RightPanel` 支持模板过滤。
- `MobileQuickMenu` 支持模板过滤。
- 存档写入 `templateId`。
- 旧存档默认 `wuxia`。
- 构建验证。

### 第二批任务

- 梳理所有武侠状态字段。
- 写 `wuxia` 默认状态。
- 搬迁装备状态。
- 搬迁战斗状态。
- 搬迁队伍状态。
- 搬迁功法状态。
- 搬迁门派状态。
- 写旧存档迁移。

### 第三批任务

- 找出所有武侠提示词。
- 抽通用提示词。
- 建模板提示词包。
- 改 AI prompt compose。
- 测试 `base` 不再注入武侠语义。

### 第四批任务

- 移动武侠面板文件。
- 清理主功能目录。
- 建 `modern` 模板。
- 编写模板开发文档。

## 11. 风险与规避

### 风险 1：一次性重构过大

规避：

- Phase 1 只做可隐藏和可选择。
- 状态迁移放到 Phase 2。
- 提示词拆分放到 Phase 3。

### 风险 2：旧存档损坏

规避：

- 旧存档没有 `templateId` 时默认 `wuxia`。
- 迁移函数只补字段，不删除原始字段。
- 至少保留一个旧存档样例做回归。

### 风险 3：UI 入口隐藏了，但逻辑仍被调用

规避：

- `App.tsx` 中所有打开武侠面板的入口都加模板判断。
- 当前 active panel 不允许时自动关闭。
- 移动端和桌面端都要测。

### 风险 4：提示词仍残留武侠规则

规避：

- 用全文搜索检查关键词。
- `base` 模板运行时打印或检查最终 prompt。
- 将武侠关键词集中到 `worldTemplates/wuxia/prompts`。

### 风险 5：新模板只是换壳

规避：

- Phase 5 必须新增非武侠模板。
- 优先做现代都市模板验证通用性。

## 12. 测试计划

### 构建测试

```powershell
npm.cmd run build
```

必须通过。

### 桌面端手测

- 进入新游戏向导。
- 选择 `base`。
- 创建游戏。
- 检查右侧面板不显示武侠入口。
- 聊天、记忆、世界书、剧情规划可用。
- 保存并读取。

### 武侠回归手测

- 进入新游戏向导。
- 选择 `wuxia`。
- 创建游戏。
- 检查装备、战斗、队伍、功法、门派可打开。
- 保存并读取。

### 移动端手测

- 调整到移动端视口。
- 检查快捷菜单。
- `base` 不显示武侠入口。
- `wuxia` 显示武侠入口。

### 旧存档兼容测试

- 使用没有 `templateId` 的旧存档。
- 读取后应自动识别为 `wuxia`。
- 武侠面板可用。

### 提示词测试

- `base` 模板最终 prompt 不应出现武侠规则。
- `wuxia` 模板最终 prompt 应包含武侠规则。

## 13. 可利用的项目内 Skills

当前项目内已安装：

```text
.codex/skills/playwright
.codex/skills/screenshot
.codex/skills/gh-fix-ci
.codex/skills/gh-address-comments
.codex/skills/security-best-practices
```

推荐用途：

- `playwright`：自动化验证新游戏向导、模板切换、面板显示。
- `screenshot`：做 UI 截图对比和视觉验收。
- `gh-fix-ci`：后续 CI 失败时分析修复。
- `gh-address-comments`：后续 PR review 时逐条处理意见。
- `security-best-practices`：API Key、存档、设置中心、安全配置改造时使用。

## 14. 新会话启动指令建议

在新会话中可以直接使用：

```text
请读取 plans/world-template-full-roadmap.md 和 plans/world-template-phase1-implementation.md，
并按照 Phase 1 开始实施。实施前先检查当前 git 状态和 npm 构建健康度。
完成后运行 npm.cmd run build，并说明 base/wuxia 模板的验收结果。
```

如果 Phase 1 已完成，则使用：

```text
请读取 plans/world-template-full-roadmap.md，
从 Phase 2 开始迁移武侠状态到 templateState.wuxia。
要求保持旧存档兼容，每迁移一个模块都运行构建验证。
```

## 15. 最终完成标准

项目完成多世界观模板化改造后，应满足：

- 默认新项目入口是 `base` 通用模板。
- 武侠旧功能作为 `wuxia` 模板存在。
- 主应用不硬编码武侠字段作为必选状态。
- 面板入口由模板声明控制。
- 提示词由通用核心和模板提示词组合而成。
- 存档包含 `templateId` 和 `templateState`。
- 旧武侠存档可以兼容读取。
- 至少存在一个非武侠模板用于验证通用性。
- 新模板可以通过注册配置接入，而不需要复制主应用逻辑。

