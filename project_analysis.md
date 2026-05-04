# 寰宇沙盘 — 项目解析报告

> 分析日期：2026-05-02

---

## 1. 项目概述

**项目名称**：寰宇沙盘（Universal Sandbox）
**类型**：AI 驱动的文字交互式 RPG（武侠/仙侠题材）
**版本**：V0.0.1
**开源协议**：LICENSE + CODE_OF_CONDUCT.md 已包含

这是一个基于 AI 大语言模型的文字冒险游戏前端项目。玩家通过自然语言与 AI 互动，AI 作为"游戏主持人"实时生成剧情、管理世界状态、维护角色数据、推进战斗等。项目设计为完全在浏览器中运行的单页应用（SPA），通过浏览器端 IndexedDB 实现持久化存储。

---

## 2. 技术栈

| 层面 | 技术选型 |
|------|----------|
| 框架 | React 19.2.4（函数组件 + Hooks） |
| 语言 | TypeScript 5.8 |
| 构建工具 | Vite 6.2 |
| 样式 | Tailwind CSS 3.4 |
| 状态管理 | 自定义 Hook（`useGame`） + React 状态 |
| 持久化 | IndexedDB（`WuxiaGameDB`） |
| AI 协议 | 多供应商（Gemini / Claude / OpenAI / DeepSeek / 智谱 / OpenAI 兼容） |
| 图片生成 | NovelAI / OpenAI / Stable Diffusion WebUI / ComfyUI |
| Token 计算 | js-tiktoken |
| 压缩 | fflate |
| 包管理 | npm（type: module） |

入口文件：`index.html` → `index.tsx` → `App.tsx`

---

## 3. 项目目录结构

```
Lu_One/
├── App.tsx                     # 应用根组件（~1656行）
├── index.tsx                   # ReactDOM 入口
├── index.html                  # HTML 入口
├── package.json
├── vite.config.ts              # Vite 配置（含 NovelAI 代理插件）
├── tsconfig.json
├── tailwind.config.cjs
├── postcss.config.cjs
├── .gitignore
│
├── components/
│   ├── layout/                 # 布局组件
│   │   ├── LandingPage.tsx     # 首页/开始页
│   │   ├── TopBar.tsx          # 顶部导航栏
│   │   ├── LeftPanel.tsx       # 左侧角色信息面板
│   │   ├── RightPanel.tsx      # 右侧功能菜单面板
│   │   └── MobileQuickMenu.tsx # 移动端快捷菜单
│   ├── features/               # 功能模块（核心游戏系统）
│   │   ├── Agreement/          # 约定系统（玩家与NPC间的协议）
│   │   ├── Auth/               # GitHub 同步登录
│   │   ├── Battle/             # 战斗系统（注释掉/未启用）
│   │   ├── Character/          # 角色档案/属性
│   │   ├── Chat/               # 主聊天界面（ChatList、InputArea、TurnItem）
│   │   ├── Equipment/          # 装备系统
│   │   ├── Inventory/          # 背包/物品系统
│   │   ├── Kungfu/             # 功法系统（注释掉/未启用）
│   │   ├── Map/                # 地图
│   │   ├── Memory/             # 记忆系统（记忆总结流程）
│   │   ├── Music/              # 音乐播放器
│   │   ├── NewGame/            # 新游戏向导
│   │   ├── NovelDecomposition/ # 小说分解工作台（原著拆解）
│   │   ├── PromptManager/      # 提示词管理器
│   │   ├── SaveLoad/           # 存档/读档
│   │   ├── Sect/               # 门派系统（注释掉/未启用）
│   │   ├── Settings/           # 设置中心（15+子面板）
│   │   ├── Social/             # 社交/NPC 系统 & 图片管理
│   │   ├── Story/              # 剧情系统 & 女主规划
│   │   ├── Task/               # 任务系统
│   │   ├── Team/               # 队伍系统
│   │   ├── World/              # 世界状态（世界演变）
│   │   └── Worldbook/          # 世界书管理器
│   └── ui/                     # 通用 UI 组件
│
├── hooks/                      # 自定义 Hooks（核心游戏逻辑）
│   └── useGame/                # useGame 子模块（分拆后的工作流）
│       ├── useGame.ts          # 主 Hook（重构后分拆）
│       ├── useGameState.ts     # 游戏状态管理
│       ├── sendWorkflow.ts     # 主剧情发送工作流
│       ├── systemPromptBuilder.ts  # 系统提示词构建
│       ├── contextSnapshot.ts  # 上下文快照
│       ├── storyState.ts       # 剧情状态管理
│       ├── bodyPolish.ts       # 正文润色
│       ├── memoryUtils.ts      # 记忆工具函数
│       ├── worldEvolutionControl.ts    # 世界演变控制
│       ├── worldEvolutionWorkflow.ts   # 世界演变工作流
│       ├── worldGenerationWorkflow.ts  # 世界生成工作流
│       ├── openingStoryWorkflow.ts     # 开局剧情工作流
│       ├── planningUpdateWorkflow.ts   # 规划更新工作流
│       ├── responseCommandProcessor.ts # 响应命令处理
│       ├── sessionLifecycleWorkflow.ts # 会话生命周期
│       ├── imagePresetWorkflow.ts      # 图片预设工作流
│       ├── npcImageStateWorkflow.ts    # NPC 图片状态
│       ├── sceneImageArchiveWorkflow.ts # 场景图片档案
│       ├── sceneImageTriggerWorkflow.ts # 场景生图触发
│       ├── playerImageWorkflow.ts      # 主角图片
│       ├── manualNpcWorkflow.ts        # 手动 NPC 工作流
│       ├── runtimeVariableWorkflow.ts  # 运行时变量
│       ├── variableCalibrationCoordinator.ts # 变量生成协调
│       ├── historyTurnWorkflow.ts      # 历史回合工作流
│       ├── timeUtils.ts        # 时间工具
│       ├── saveLoad/           # 存读档
│       ├── config/             # 配置持久化
│       └── image/              # 手动图片动作
│
├── services/                   # 服务层
│   ├── dbService.ts            # IndexedDB 持久化（存档、设置、图片资源）
│   ├── ai/                     # AI 接口服务
│   └── novelDecompositionScheduler.ts  # 小说分解调度器
│
├── prompts/                    # 提示词系统
│   ├── core/                   # 核心提示词
│   ├── shared/                 # 共享提示词
│   ├── runtime/                # 运行时提示词
│   └── stats/                  # 统计提示词
│
├── models/                     # 数据模型（按域拆分）
│   ├── system.ts               # 系统配置（接口、图片、锚点）
│   ├── character.ts            # 角色数据
│   ├── environment.ts          # 环境数据
│   ├── world.ts                # 世界数据
│   ├── battle.ts               # 战斗数据
│   ├── social.ts               # 社交/NPC 数据
│   ├── story.ts                # 剧情数据
│   ├── storyPlan.ts            # 剧情规划
│   ├── heroinePlan.ts          # 女主剧情规划
│   ├── sect.ts                 # 门派数据
│   ├── task.ts                 # 任务/约定数据
│   ├── kungfu.ts               # 功法数据
│   ├── item.ts                 # 物品数据
│   ├── imageGeneration.ts      # 图片生成数据
│   └── fandomPlanning/         # 同人模式规划
│
├── types/                      # 类型定义（兼容层）
├── utils/                      # 工具函数
│   ├── apiConfig.ts            # API 配置工具
│   ├── visualSettings.ts       # 视觉设置工具
│   ├── imageAssets.ts          # 图片资源工具
│   ├── promptFeatureToggles.ts # 提示词特性开关
│   └── settingsSchema.ts       # 设置 Schema
│
├── data/                       # 预设数据
│   ├── presets.ts              # 天赋/背景/功法等预设
│   ├── newGamePresets.ts       # 新游戏预设
│   └── world.ts                # 世界预设
│
├── styles/                     # 样式文件
├── scripts/                    # 脚本
│   ├── novelai-proxy.ps1       # NovelAI PowerShell 代理
│   └── promptStressTest.js     # 提示词压力测试
│
├── docs/                       # 项目文档
│   ├── COT_Conflict_Analysis.md                          # COT 冲突分析
│   ├── COT_Fix_Plan.md                                   # COT 修正方案
│   ├── 剧情规划-女主规划-小说分解-动态世界联动重构计划.md    # 联动重构计划
│   ├── 小说分解-主剧情章节联动改造计划.md                  # 章节联动改造
│   └── 项目功能梳理与重构任务清单.md                      # 功能清单与重构任务
│
└── node_modules/
```

---

## 4. 核心架构

### 4.1 视图结构

应用通过 `state.view` 切换三种视图：

1. **home** — 首页/LandingPage，提供新游戏、读档、图册管理、世界书管理、小说分解、设置等入口
2. **new_game** — 新游戏向导，配置角色/世界参数后初始化
3. **game** — 主游戏界面（三栏布局）：
   - 左栏（14.28%）：角色信息面板（LeftPanel）
   - 中栏（弹性）：聊天区域（ChatList + InputArea + 背景图片）
   - 右栏（14.28%）：功能菜单（RightPanel）
   - 底部：走马灯信息条（世界大事）
   - 移动端：底部快捷菜单 + 全屏弹窗式面板

### 4.2 状态管理核心

**`useGame` Hook** 是整个应用的状态中枢，返回：

- `state` — 游戏运行时状态（角色、环境、社交、世界、战斗、剧情、记忆等）
- `meta` — 元数据/UI 控制状态（通知、加载、进度、弹窗状态等）
- `setters` — 状态更新函数集合
- `actions` — 业务操作函数集合（发送消息、存档、读档、生图等）

状态持久化通过 `services/dbService.ts` 使用 IndexedDB（`WuxiaGameDB`）实现，包含三个 store：
- `saves` — 存档数据
- `settings` — 设置持久化
- `image_assets` — 图片资源缓存

### 4.3 AI 交互流程

```
用户输入 → 构建系统提示词(systemPromptBuilder)
          → 装配上下文(记忆系统、NPC档案、剧情规划、世界状态)
          → 调用 AI API(textAIService)
          → 流式返回 & 解析结构化响应
          → 执行命令(变量修改、状态更新)
          → 记忆压缩(如需要)
          → 自动存档
```

### 4.4 提示词系统 (COT)

项目维护了多套 COT（Chain of Thought）提示词，对应不同 AI 任务：

- 主剧情 COT — 正文回合生成
- 开局 COT — 世界初始化
- 女主规划 COT — 女主线规划
- 判定 COT — 战斗/事件判定
- 世界演变 COT — 后台世界推进
- 变量校准 COT — 数据修正
- 回忆检索 COT — 记忆系统
- 正文润色 COT — 文本优化
- 小说分解 COT — 原著拆解

---

## 5. 游戏系统模块

### 5.1 角色系统（Character）
- 属性：姓名、年龄、性别、血量、内力、金钱（金元宝/银子/铜钱）
- 装备：头部、胸部、盔甲、武器、坐骑等 12 个槽位
- 天赋/背景：30+ 预设天赋、20+ 预设背景
- BUFF 与突破条件
- 图片档案：头象、立绘、背景图

### 5.2 社交系统（Social）
- NPC 管理：创建、删除、重要性标注、在场/离场切换
- NPC 属性：好感度、好感趋势、上场状态、演出频率、NTR 标记
- 秘密档案/香闺秘档
- 图片生成：NPC 生图、场景生图、画师串预设管理

### 5.3 世界系统（World）
- 地图与建筑
- 活跃 NPC 追踪
- 进行中事件
- 已结算事件
- 江湖史册
- 世界演变（定时后台 AI 推进世界状态）

### 5.4 剧情系统（Story）
- 章节管理
- 当前/下一章预告
- 历史卷宗
- 近/中/长期剧情规划
- 待触发事件
- 关键剧情变量组
- 群像镜头排期
- 女主剧情规划（女主档案、互动排期、镜头规划）

### 5.5 战斗系统（Battle）
- 敌方列表
- 战斗状态
- 战斗结束自动清理
- 当前为未启用状态（代码注释掉）

### 5.6 门派系统（Sect）
- 玩家门派
- 职位/贡献/兑换
- 门派任务
- 当前为未启用状态

### 5.7 任务与约定系统
- 独立任务列表
- 约定（与 NPC 的协议）

### 5.8 物品与装备系统
- 背包管理
- 装备槽位切换

### 5.9 记忆系统（Memory）
- 立即记忆
- 短期记忆
- 长期四段记忆
- 记忆压缩（AI 总结生成）
- 手动/自动触发

### 5.10 小说分解系统
- 上传原著小说
- AI 拆解章节
- 提取角色/事件/时间线
- 与主线剧情联动注入

### 5.11 同人模式
- 同人世界观融合
- 同人剧情规划（独立结构）
- 同人女主剧情规划（独立结构）
- 境界体系注入

---

## 6. 设置系统（Settings）

设置面板包含以下子页：

| 设置页 | 功能 |
|--------|------|
| API 设置 | 多供应商接口配置、模型选择 |
| 记忆设置 | 记忆压缩策略、容量限制 |
| 提示词管理 | 自定义提示词编辑 |
| 世界设置 | 世界参数配置 |
| 游戏设置 | 难度、模式等开关 |
| 现实模式 | 独立 API GPT 模式开关 |
| 酒馆预设 | 提示词预设导入/管理 |
| 历史查看 | 对话历史浏览 |
| 上下文查看 | 运行时上下文快照 |
| 视觉设置 | 主题、字体、背景等 |
| 主题设置 | 主题颜色配置 |
| 存储管理 | 存档清理 |
| NPC 管理器 | 手动创建/编辑/删除 NPC |
| 变量管理器 | 运行时变量编辑 |
| 小说分解设置 | 小说分解 API 配置 |
| Prompt 管理器 | 提示词管理入口 |

---

## 7. 多供应商 AI 支持

支持以下 AI 供应商：

- Google Gemini
- Anthropic Claude
- OpenAI（及兼容接口）
- DeepSeek
- 智谱 AI
- SiliconFlow / Together / Groq（通过 OpenAI 兼容模式）

每个功能模块可独立配置使用不同的模型/API：
- 主剧情生成
- 剧情回忆检索
- 记忆总结
- 文章优化
- 变量计算
- 世界演变
- 文生图
- 场景文生图
- 生图词组转化器
- 规划分析
- 小说拆分

---

## 8. 图片生成系统

支持后端：
- OpenAI DALL-E
- NovelAI
- Stable Diffusion WebUI
- ComfyUI

功能：
- NPC 头像/立绘/背景图生成
- 场景图生成（可设为聊天背景）
- 常驻壁纸设置
- 画师串预设（管理/导入/导出）
- 词组转化器预设
- 角色锚点（外观特征锁定，跨生图复用）
- 香闺秘档特殊部位生图
- 图片本地保存
- 场景图自动注入（基于剧情描述触发场景生图）

---

## 9. 当前重构状态

根据 `docs/项目功能梳理与重构任务清单.md`，项目正在进行大规模重构：

### 已完成的分离
- `hooks/useGame.ts` 从 6223 行拆分为多个子工作流模块
- `services/aiService.ts` 从 2489 行按功能域拆分
- 提示词系统按 COT 类型独立文件管理
- 数据模型从单文件 `types.ts` 拆分为 `models/` 下按域独立模块

### 进行中的重构
- COT 提示词冲突修正（统一协议、减少歧义）
- 剧情规划/女主规划/小说分解/动态世界联动重构
- 原著章节推进系统（小说分解 → 主剧情 → 规划分析 → 世界演变）
- 主链与子链分层（主剧情生成 vs 后台维护）

### 已知结构问题
- `useGameState` 与 `useGame` 存在重复实现
- COT 版本切换通过覆盖方式实现（非直接引用）
- 文本 API 调用路径未完全统一
- 部分旧兼容逻辑仍深度参与主流程

---

## 10. 特色设计

1. **中文命名约定**：代码大量使用中文变量名、函数名、类型名，形成独特的领域驱动设计风格
2. **武侠 UI**：金色双重边框、角落纹饰、墨水黑底色、走马灯信息条
3. **响应式设计**：桌面端三栏布局，移动端全屏弹窗 + 底部快捷菜单
4. **懒加载架构**：所有功能面板通过 `React.lazy` + `Suspense` 按需加载，并通过 `requestIdleCallback` 预加载
5. **NovelAI 开发代理**：Vite 开发服务器内置了 PowerShell 代理，解决浏览器直连 NovelAI 的跨域问题
6. **Umami 分析**：集成 Umami 匿名访问统计
7. **GitHub 同步**：支持通过 GitHub 同步存档数据

---

## 11. 运行命令

```bash
npm run dev       # 开发模式（端口 3000）
npm run build     # 生产构建
npm run preview   # 预览生产构建
npm run stress:test  # 提示词压力测试
```

环境变量需配置 `GEMINI_API_KEY`。

---

## 12. 总结

**寰宇沙盘**是一个功能完备、架构复杂的 AI 叙事游戏前端。它实现了从角色创建、世界生成、多轮对话交互、状态管理、记忆保持到图片生成的完整游戏循环。项目采用中文命名的领域建模、多供应商 AI 适配、浏览器本地持久化等特色设计，目前正处于大规模架构重构阶段，目标是将一个高度耦合的单体应用演进为分层清晰、职责分明的工作流架构。
