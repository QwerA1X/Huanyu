# 多世界观模板化 Phase 1-3 修改总结

更新时间：2026-05-05

## 1. 当前状态

项目已经推进到 Phase 3：模板注册、模板面板开关、武侠状态存档迁移适配、提示词运行时过滤均已完成。

当前改造仍处于未提交状态。工作区中存在代码修改和新增文件，后续新会话应先读取本文档，再继续 Phase 4。

已验证：

```powershell
npm.cmd run build
```

结果：通过。

构建仍保留既有警告：

- `/assets/images/ui/paper-texture.png` 构建时未解析，运行时解析。
- `/ui/wuxia-bg-texture.png` 构建时未解析，运行时解析。
- `vendor -> react-vendor -> vendor` circular chunk 警告。
- `game-runtime`、`tiktoken-vendor` 等 chunk 体积较大。

这些警告不是本轮 Phase 1-3 新增的阻断问题。

## 2. 新增文件

### 2.1 方案与实施文档

- `plans/world-template-full-roadmap.md`
- `plans/world-template-phase1-implementation.md`
- `plans/world-template-phase2-implementation.md`
- `plans/world-template-phase3-implementation.md`
- `plans/world-template-phase1-3-change-summary.md`

### 2.2 世界观模板层

- `worldTemplates/types.ts`
- `worldTemplates/index.ts`
- `worldTemplates/base.ts`
- `worldTemplates/wuxia.ts`
- `worldTemplates/wuxiaState.ts`
- `worldTemplates/wuxia/prompts.ts`

## 3. 修改文件

当前主要修改文件：

- `App.tsx`
- `components/features/NewGame/NewGameWizard.tsx`
- `components/features/NewGame/mobile/MobileNewGameWizard.tsx`
- `components/layout/MobileQuickMenu.tsx`
- `components/layout/RightPanel.tsx`
- `hooks/useGame.ts`
- `hooks/useGame/promptRuntime.ts`
- `hooks/useGame/saveCoordinator.ts`
- `hooks/useGame/saveLoad/saveLoadWorkflow.ts`
- `hooks/useGame/sessionLifecycleWorkflow.ts`
- `hooks/useGame/systemPromptBuilder.ts`
- `hooks/useGameState.ts`
- `models/system.ts`

## 4. Phase 1 完成内容：模板注册与面板开关

### 4.1 新增模板注册层

新增 `worldTemplates/` 作为模板注册入口。

核心类型位于：

```text
worldTemplates/types.ts
```

当前定义：

- `WorldTemplateId = 'base' | 'wuxia'`
- `WorldTemplatePanelId`
- `WorldTemplateDefinition`

模板注册入口位于：

```text
worldTemplates/index.ts
```

提供：

- `DEFAULT_WORLD_TEMPLATE_ID = 'base'`
- `LEGACY_WORLD_TEMPLATE_ID = 'wuxia'`
- `worldTemplateList`
- `worldTemplateRegistry`
- `normalizeWorldTemplateId`
- `getWorldTemplate`
- `isWorldTemplatePanelEnabled`
- `createDefaultTemplateState`
- 中文别名导出：
  - `世界模板列表`
  - `规范化世界模板ID`
  - `获取世界模板`
  - `世界模板是否启用面板`
  - `创建默认模板扩展状态`

### 4.2 新增 base 模板

文件：

```text
worldTemplates/base.ts
```

定位：通用叙事模板。

启用面板：

- `character`
- `inventory`
- `social`
- `world`
- `map`
- `task`
- `agreement`
- `story`
- `heroinePlan`
- `memory`
- `imageManager`
- `novelDecomposition`
- `save`
- `load`
- `settings`

不启用：

- `equipment`
- `battle`
- `team`
- `kungfu`
- `sect`

### 4.3 新增 wuxia 模板

文件：

```text
worldTemplates/wuxia.ts
```

定位：保留旧武侠能力的模板扩展。

启用面板包含 `base` 的通用面板，并额外启用：

- `equipment`
- `battle`
- `team`
- `kungfu`
- `sect`

同时注册：

- `defaultTemplateState.wuxia`
- `promptIds`
- `promptGroups`

### 4.4 新游戏向导支持模板选择

修改：

- `components/features/NewGame/NewGameWizard.tsx`
- `components/features/NewGame/mobile/MobileNewGameWizard.tsx`

新增行为：

- 新游戏默认模板为 `base`。
- 新游戏向导可以选择 `base` 或 `wuxia`。
- 生成世界时将 `templateId` 写入 `WorldGenConfig`。

### 4.5 应用状态增加模板字段

修改：

- `hooks/useGameState.ts`
- `models/system.ts`

新增状态：

```ts
templateId
templateState
setTemplateId
setTemplateState
```

`WorldGenConfig` / 存档结构增加：

```ts
templateId?: WorldTemplateId;
templateState?: Record<string, unknown>;
```

### 4.6 桌面与移动端面板过滤

修改：

- `components/layout/RightPanel.tsx`
- `components/layout/MobileQuickMenu.tsx`
- `App.tsx`

新增行为：

- `RightPanel` 根据 `enabledPanels` 过滤菜单。
- `MobileQuickMenu` 根据 `enabledPanels` 过滤移动端入口。
- `App.tsx` 根据当前模板计算 `currentTemplate` / `enabledPanels`。
- 打开武侠专属面板时增加模板判断。
- 渲染武侠专属 Modal 时增加模板判断。
- 当前模板不允许某个移动窗口时，会避免继续显示该窗口。

验收目标：

- `base` 下不显示装备、战斗、队伍、功法、门派。
- `wuxia` 下旧面板仍可显示。

## 5. Phase 2 完成内容：武侠状态迁移适配

### 5.1 新增 wuxiaState 适配层

文件：

```text
worldTemplates/wuxiaState.ts
```

职责：

- 从当前运行态构建 `templateState.wuxia`。
- 将旧存档顶层武侠字段迁移到 `templateState.wuxia`。
- 从 `templateState.wuxia` 回填现有运行态，保证旧 UI 和旧 AI 链路继续工作。
- 为通用模板生成“去武侠化”的角色/世界副本，避免通用存档继续携带武侠专属字段。

当前 `templateState.wuxia` 归纳的模块：

- `equipment`
- `inventory`
- `kungfu`
- `realm`
- `battle`
- `team`
- `sect`
- `jianghu`

### 5.2 保存行为变化

修改：

```text
hooks/useGame/saveCoordinator.ts
```

保存时：

- `wuxia` 模板会把武侠状态写入 `templateState.wuxia`。
- 顶层 `战斗`、`玩家门派` 不再作为新存档的主要写入位置。
- 顶层 `角色数据` 保留通用角色信息，武侠专属字段被整理到模板状态。
- 顶层 `世界.江湖史册` 迁入 `templateState.wuxia.jianghu`。

### 5.3 读取行为变化

读取时：

- 没有 `templateId` 的旧存档按 `wuxia` 处理。
- 如果旧存档没有 `templateState.wuxia`，会从旧顶层字段生成。
- 迁移后的武侠状态会回填当前运行态，因此装备、战斗、队伍、功法、门派等旧面板仍能正常读取。

### 5.4 状态传递链路更新

修改：

- `hooks/useGame.ts`
- `hooks/useGame/saveLoad/saveLoadWorkflow.ts`
- `hooks/useGame/sessionLifecycleWorkflow.ts`

新增传递：

- `templateId`
- `templateState`
- `setTemplateId`
- `setTemplateState`

新游戏生命周期中会按 `worldConfig.templateId` 设置模板，并初始化默认 `templateState`。

## 6. Phase 3 完成内容：提示词模板化过滤

### 6.1 新增武侠提示词包声明

文件：

```text
worldTemplates/wuxia/prompts.ts
```

声明：

- `wuxiaPromptIds`
- `wuxiaPromptGroups`

这些 id 用于识别武侠专属提示词。

当前包含的武侠提示词 id 类型：

- 境界规则：`core_realm`
- 战斗思维链/战斗规则：`core_cot_combat`、`stat_combat`
- 修炼规则：`stat_cultivation`
- 功法规则：`stat_kungfu`
- 掉落、经验、物品、重量引用等数值提示词
- 难度与体质相关变体：
  - `diff_check_*`
  - `diff_game_*`
  - `diff_phys_*`

### 6.2 promptRuntime 支持模板过滤

修改：

```text
hooks/useGame/promptRuntime.ts
```

新增行为：

- `buildRuntimePromptPool` 接收 `templateId`。
- 当前模板不是 `wuxia` 时，过滤掉 `wuxiaPromptIds` 对应的提示词。

目标：

- `base` 模板的运行时 prompt 池不再包含武侠专属规则。
- `wuxia` 模板保留旧武侠规则。

### 6.3 systemPromptBuilder 支持非武侠上下文

修改：

```text
hooks/useGame/systemPromptBuilder.ts
```

新增行为：

当模板不是 `wuxia` 时：

- 禁用修炼体系相关 prompt 过滤。
- 跳过境界模板 prompt 注入。
- 跳过 fandom realm block replacement。
- 跳过战斗上下文注入。
- 跳过门派上下文注入。
- 难度提示词摘要基于模板过滤后的 prompt pool 构建。

### 6.4 useGame prompt 依赖更新

修改：

```text
hooks/useGame.ts
```

新增行为：

- prompt builder 接收 `templateId`。
- prompt builder 接收 `templateState`。
- 上下文快照缓存会在 `templateId` 或 `templateState` 变化时失效。

## 7. 当前架构结果

目前已经具备：

- `base` / `wuxia` 双模板。
- 默认新项目入口为 `base`。
- 旧武侠能力保留在 `wuxia`。
- 面板入口由模板启用列表控制。
- 存档结构包含 `templateId` / `templateState`。
- 旧存档默认识别为 `wuxia`。
- 武侠状态保存进 `templateState.wuxia`。
- 非武侠模板运行时过滤武侠提示词。

尚未完成：

- 武侠 UI 面板文件还没有移动到 `worldTemplates/wuxia/panels`。
- 武侠面板内部数据源仍主要依赖旧运行态字段，当前通过回填兼容。
- AI 命令协议还没有完全改为 `gameState.templateState.wuxia.<module>`。
- 通用 prompt 与武侠 prompt 还没有物理上彻底拆目录，只完成了运行时过滤和模板声明。
- 还没有新增 `modern` 或其他非武侠样板模板。
- 没有新增 Playwright 自动化测试。

## 8. 当前验证记录

已执行：

```powershell
npm.cmd run build
```

结果：通过。

最近一次构建产物中可以看到：

- `EquipmentModal`
- `BattleModal`
- `TeamModal`
- `KungfuModal`
- `SectModal`
- `MobileBattleModal`
- `MobileKungfuModal`
- `MobileTeamModal`
- `MobileSect`

说明 Phase 4 之前这些旧武侠 UI 仍在原位置参与构建，尚未移动。

## 9. 风险与注意事项

### 9.1 PowerShell 中文显示乱码

部分中文文件内容在 PowerShell 输出中显示为乱码，但 `npm.cmd run build` 已通过。后续编辑中文字段时建议使用编辑器或确保 UTF-8 编码，避免误判文本损坏。

### 9.2 Phase 2 是兼容式迁移，不是彻底切断

当前武侠状态仍会回填旧运行态字段。这样做是为了保证旧 UI 和旧 AI 链路不崩。

后续如果要真正清理主状态，需要另开更细的迁移任务，逐个面板把数据源改成 `templateState.wuxia`。

### 9.3 prompt 拆分还不是最终形态

Phase 3 当前做法是：

- 声明武侠 prompt ids。
- 在运行时按模板过滤。
- 在 system prompt builder 中按模板跳过武侠上下文。

这不是最终的物理拆分。最终仍建议将通用提示词和武侠提示词移动到更清晰的目录结构。

### 9.4 面板隐藏不等于代码删除

`base` 现在应隐藏武侠面板，但相关组件仍存在、仍参与构建。Phase 4 才处理 UI 文件重组。

## 10. Phase 4 建议入口

Phase 4 目标：移动武侠 UI 面板到模板目录，不改变行为。

建议目录：

```text
worldTemplates/wuxia/panels/
  EquipmentModal.tsx
  BattleModal.tsx
  TeamModal.tsx
  KungfuModal.tsx
  SectModal.tsx
  mobile/
    MobileBattleModal.tsx
    MobileTeamModal.tsx
    MobileKungfuModal.tsx
    MobileSect.tsx
```

推荐顺序：

1. 先只建立 `worldTemplates/wuxia/panels/` 目录和 barrel export。
2. 移动装备面板，更新 import，运行构建。
3. 移动战斗面板，更新 import，运行构建。
4. 移动队伍面板，更新 import，运行构建。
5. 移动功法面板，更新 import，运行构建。
6. 移动门派面板，更新 import，运行构建。
7. 移动对应移动端面板，更新 import，运行构建。
8. 确认 `App.tsx`、`RightPanel.tsx`、`MobileQuickMenu.tsx` 的 panel id 不变。

Phase 4 不建议做：

- 不重写面板内部状态逻辑。
- 不删除旧状态字段。
- 不改 AI 命令协议。
- 不新增 modern 模板。

## 11. 新会话建议启动语

如果继续 Phase 4，可以使用：

```text
请读取 plans/world-template-full-roadmap.md、
plans/world-template-phase1-3-change-summary.md，
并从 Phase 4 开始：将武侠 UI 面板移动到 worldTemplates/wuxia/panels。
要求保持行为不变，每移动一组面板后运行 npm.cmd run build。
```

如果需要先检查 Phase 1-3，可以使用：

```text
请读取 plans/world-template-phase1-3-change-summary.md，
检查当前 Phase 1-3 改造是否完整，并运行 npm.cmd run build。
然后列出进入 Phase 4 前需要修补的问题。
```

## 12. 当前工作区交接清单

新会话开始后建议先执行：

```powershell
git status --short
npm.cmd run build
```

然后读取：

```text
plans/world-template-full-roadmap.md
plans/world-template-phase1-3-change-summary.md
plans/world-template-phase3-implementation.md
```

重点检查：

- `worldTemplates/index.ts`
- `worldTemplates/wuxiaState.ts`
- `hooks/useGame/saveCoordinator.ts`
- `hooks/useGame/promptRuntime.ts`
- `hooks/useGame/systemPromptBuilder.ts`
- `App.tsx`

