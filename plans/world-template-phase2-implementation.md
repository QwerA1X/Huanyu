# 多世界观模板化 Phase 2 实施记录

## 完成范围

本阶段完成了武侠专属状态向 `templateState.wuxia` 的存档级迁移适配。

新增 `worldTemplates/wuxiaState.ts`，集中负责：

- 从当前运行态构建 `templateState.wuxia`
- 将旧存档顶层武侠字段迁移进 `templateState.wuxia`
- 从 `templateState.wuxia` 回填现有运行态，保证旧面板和 AI 链路仍能工作
- 生成通用模板存档用的角色/世界副本，避免通用存档继续携带武侠字段

`templateState.wuxia` 当前包含：

- `equipment`: 主角装备栏
- `inventory`: 主角物品列表
- `kungfu`: 主角功法列表
- `realm`: 境界、境界层级、经验、突破条件、BUFF
- `battle`: 战斗状态
- `team`: 队友 NPC 列表
- `sect`: 玩家门派状态
- `jianghu`: 江湖史册

## 修改文件

- `worldTemplates/wuxiaState.ts`
- `worldTemplates/wuxia.ts`
- `worldTemplates/index.ts`
- `hooks/useGame/saveCoordinator.ts`

## 行为变化

保存时：

- `wuxia` 模板会把武侠状态写入 `templateState.wuxia`
- 顶层 `战斗`、`玩家门派` 不再写入新存档
- 顶层 `角色数据` 会保留通用角色信息，武侠专属字段被重置为通用默认值
- 顶层 `世界.江湖史册` 会被清空，真实数据进入 `templateState.wuxia.jianghu`

读取时：

- 没有 `templateId` 的旧存档仍按 `wuxia` 处理
- 如果旧存档没有 `templateState.wuxia`，会从顶层旧字段迁移生成
- 迁移后的武侠状态会回填到当前运行态，所以装备、战斗、队伍、功法、门派等旧面板仍可正常读取

## 验证

已执行：

```powershell
npm.cmd run build
```

结果：通过。

构建仍保留既有警告：

- 部分图片资源在构建时未解析，运行时继续解析
- chunk 体积较大
- `vendor -> react-vendor -> vendor` 循环 chunk 警告

这些警告不是本阶段新增的阻断项。

## Phase 3 接续建议

Phase 3 应从提示词拆分开始：

1. 建立通用核心提示词与模板提示词的组合入口。
2. 将武侠规则提示词迁入 `worldTemplates/wuxia/prompts` 或同等模板目录。
3. 让最终 prompt 根据 `templateId` 注入模板提示词。
4. 验证 `base` 模板最终上下文不再出现武侠规则。
5. 验证 `wuxia` 模板仍能使用装备、功法、门派、战斗等扩展命令。

本阶段保留了旧运行态字段，这是刻意的兼容策略。Phase 3 不需要先重写 UI 面板数据源，可以直接处理 prompt compose；真正移动面板文件建议留到 Phase 4。
