# AI Interaction Framework — Design Document

**Date:** 2026-05-05 (revised 2026-05-06)
**Status:** Draft — Post-Review Revision
**Project:** D:\Ai\Lu_One

---

## 1. Overview

### 1.1 Motivation

Lu_One (寰宇沙盘) 目前是一个硬编码的武侠叙事游戏。所有类型定义、提示词模板、状态逻辑、UI 面板都深度绑定武侠领域。要支持新的世界观（科幻、现代、奇幻）或新的交互形式（聊天、工作台），需要大量代码修改。

目标：将 Lu_One 转型为一个**通用的个人 AI 交互定制框架**。武侠只是该框架的一个默认预设配置。

### 1.2 Core Capabilities

用户可以通过配置（而非代码）实现：

1. 自由定义角色结构（字段、属性、验证规则）
2. 自由定义世界观设定（地图、势力、历史、规则）
3. 自由定义 AI 行为规则（约束、风格、输出格式）
4. 自由决定哪些上下文进入模型（slot 式提示词组装）
5. 启用或禁用模块（配置组合，非代码插件）
6. 保存不同配置组合为预设（导入/导出/分享）
7. 同一套底层系统支持叙事推演、AI 工作台等不同场景

---

## 2. Guiding Principles

1. **这是长期目标架构，不是一次性重写计划。**
2. 第一阶段不允许直接删除或替换现有 `models/`、`useGame.ts`、`systemPromptBuilder.ts`、`worldbook.ts`、`storyResponseParser.ts`、`worldTemplates/`。
3. 新框架必须先以并行方式接入，确认可运行后再逐步迁移旧功能。
4. "消除 350KB 硬编码领域代码"是长期迁移结果，不是第一阶段任务。
5. "新增 4000 行框架 TS + 2000 行 JSON 配置"必须拆成 MVP 和后续扩展，不能一次性实现。
6. Wuxia 只能作为默认 profile/module 示例，不再作为框架核心硬编码。
7. Module 必须是数据配置模块，不是插件系统，不允许任意执行代码。
8. UI 第一版只实现 Built-in Shell + Config-driven Panels，不实现复杂 module custom components。
9. 第一版必须能跑通一个最小闭环。
10. 每个阶段都必须保证 `npm run build` 通过。
11. **实现计划必须测试优先。** 第一个实现目标是 headless integration test。UI 工作在完整 runtime loop 通过后再开始。
12. **Phase 1 目标是先跑通 headless runtime（无复杂 UI 的最小闭环），不是做出完整界面。**

---

## 3. Long-Term Architecture (Target)

```
┌─────────────────────────────────────────────────────┐
│ LAYER 3 — UI                                        │
│ Built-in Shell + Config-Driven Panels               │
│ (ChatList, InputArea, Settings, Auto-generated forms)│
├─────────────────────────────────────────────────────┤
│ LAYER 2 — Configuration                             │
│ Schema Engine + Prompt Assembler + Profile Manager  │
│ + Module Loader + Preset Manager + Response Parser  │
├─────────────────────────────────────────────────────┤
│ LAYER 1 — Engine                                    │
│ Message Orchestrator + State Manager                │
│ + Command Processor + Memory Manager                │
│ + Session Lifecycle + Post-Turn Hook Executor       │
├─────────────────────────────────────────────────────┤
│ LAYER 0 — Transport                                 │
│ AI Client + Database + File I/O                     │
│ + JSON Repair + Token Estimator                     │
└─────────────────────────────────────────────────────┘
```

### 3.1 Corrected Data Flow

```
User Input
  → Layer 3 UI (captures input, observes state)
  → Layer 1 Engine (orchestrates the turn)
    → Layer 2 Configuration (assembles prompt, parses response)
    → Layer 0 Transport (calls AI, persists data)
  → Layer 1 Engine (applies state changes, saves session)
  → Layer 3 UI (re-renders from updated state)
```

Layer 2 is a configuration and assembly capability. It is NOT called directly by UI. It is called by Engine when Engine needs prompt assembly or response parsing. Layer 2 does not own the runtime flow.

### 3.2 Layer Responsibilities

| Layer | Responsibility | Knows About | Does NOT Know About |
|-------|---------------|-------------|---------------------|
| 0 | External system communication | HTTP, IndexedDB, file formats | Game state, prompts, domain logic |
| 1 | Turn lifecycle, state management, command execution | Generic state trees, message lists, memory tiers | Specific fields, prompt content, UI layout |
| 2 | Schema validation, prompt assembly, profile/module management | JSON Schema, slot definitions, template variables | HTTP, IndexedDB, React components |
| 3 | Rendering UI from config, user interaction | React components, CSS, DOM | AI API details, database internals |

---

## 4. Layer 0 — Transport

Thin wrappers over external systems. No domain knowledge.

### 4.1 Modules

| Module | From | Changes |
|--------|------|---------|
| **AI Client** | `services/ai/chatCompletionClient.ts` | Strip COT logic; pure message sender |
| **Database** | `services/dbService.ts` | Generalize from game-save schema to generic KV store |
| **File I/O** | `services/epubImport.ts`, `saveArchiveService.ts` | Generalize save format awareness |
| **JSON Repair** | `utils/jsonRepair.ts` | Unchanged |
| **Token Estimator** | `utils/tokenEstimate.ts` | Unchanged |

### 4.2 Image Pipeline — Optional / Legacy

Image Pipeline (`services/ai/imageTasks.ts`, `utils/imageAssets.ts`) is **optional legacy infrastructure**.

- It is **not part of Phase 1 MVP.**
- It **must not affect the minimal runtime loop.**
- It may be integrated in Phase 2+ as an optional capability.
- The framework core must function without it.

### 4.3 Public API (conceptual)

```typescript
// AI Client
streamChat(messages: Message[], config: AIConfig): AsyncIterable<string>
completeChat(messages: Message[], config: AIConfig): Promise<string>

// Database
db.save(key: string, value: unknown): Promise<void>
db.load<T>(key: string): Promise<T | null>
db.delete(key: string): Promise<void>
db.list(prefix: string): Promise<{ key: string; updatedAt: number }[]>

// File I/O
parseEPUB(file: File): Promise<Chapter[]>
exportZIP(entries: Record<string, unknown>): Promise<Blob>
importZIP(blob: Blob): Promise<Record<string, unknown>>

// JSON Repair
repairAndParse<T>(text: string): { value: T | null; repaired: boolean; error?: string }

// Token Estimator
estimateTokens(text: string, model?: string): number
```

---

## 5. Layer 1 — Engine

Domain-agnostic orchestration. All domain behavior comes from Layer 2 config.

### 5.1 Sub-Systems

#### Message Orchestrator

The turn loop. Single entry point: `processTurn(userInput)`.

```
① Request context snapshot from Layer 2
② Build ordered message list (system prompt + history + user input)
③ Call Layer 0 AI Client (streaming or mock for testing)
④ Request Layer 2 to parse response text
⑤ Apply parsed commands to state tree via StateManager
⑥ Update memory entries via MemoryManager
⑦ Append to history
⑧ Execute post-turn hooks
⑨ Persist session via SessionLifecycle
⑩ Return TurnResult for UI observation
```

#### State Manager

Schema-driven state tree. Initializes from schema, validates all mutations.

```typescript
init(schema: StateSchema): StateTree
applyCommand(cmd: Command, schema: StateSchema, state: StateTree): Result
getSnapshot(state: StateTree): StateTree  // deep copy
serialize(state: StateTree): unknown
deserialize(data: unknown, schema: StateSchema): StateTree
```

#### Command Processor

Processes AI-generated commands. Same `{action, key, value}` format as current `tavern_commands`.

```typescript
parseCommands(responseText: string, parserConfig: ParserConfig): Command[]
validateCommand(cmd: Command, schema: StateSchema): ValidationResult
executeCommands(cmds: Command[], state: StateTree, schema: StateSchema): ExecutionResult[]
```

Actions: `set`, `add`, `push`, `delete`, `sub`.
Validation: path must exist in schema, field must be `writable: true`, value must match type.

See Section 10 for safety boundaries.

#### Memory Manager (Phase 1A — Minimal)

Phase 1A memory is deliberately minimal:

```
- Recent messages only (from history)
- Optional extracted memory text from parsed response (<短期记忆> tag content)
- No compression
- No multi-tier promotion
- No AI summarization
```

N-tier memory pipeline (Immediate → Short → Mid → Long with compression prompts) is a **Phase 2+** capability.

```typescript
// Phase 1A API
pushMemory(text: string, timestamp: number): void
getRecentMemory(maxEntries: number): MemoryEntry[]
clearMemory(): void
```

#### Session Lifecycle

```typescript
createSession(profileId: string): Session
saveSession(session: Session): string  // returns saveId
loadSession(saveId: string): Session
```

Session = profile reference + state tree + message history + memory entries.

#### Post-Turn Hook Executor (Phase 1A — Minimal)

Phase 1A implements only **auto-calibration** as a direct function call.

```
Phase 1A PostHook:
  - only auto-calibration
  - implemented as a direct function call
  - no ai-subtask
  - no extra AI calls
  - no world evolution
  - no planning
```

The `PostHookExecutor` interface is defined for future extension, but Phase 1A implements exactly one hook type.

```typescript
// Phase 1A
interface PostHook {
  type: "auto-calibration";
}

function executePostHooks(hooks: PostHook[], state: StateTree, schema: StateSchema): HookResult[]
```

---

## 6. Layer 2 — Configuration

This is where "customizable" happens. All JSON-driven.

### 6.1 Schema Engine

Extended JSON Schema for state tree definition.

**Standard JSON Schema fields:** `type`, `properties`, `items`, `required`, `enum`, `minimum`, `maximum`, `default`, `description`.

**Framework extensions:**

| Extension | Type | Purpose |
|-----------|------|---------|
| `writable` | `boolean` | Can AI modify this field via commands? |
| `ui` | `object` | Widget hint: `{ label, widget, icon, panel, tab, order }` |
| `calibrate` | `object` | Auto-correction: `{ clamp: { min, maxField? }, sync: { sourceField } }` |
| `format` | `string` | Custom validator: `integer`, `positive`, `non-empty-string` |
| `memoryArchive` | `boolean` | Auto-archive field value to memory on change |

**Widget types:** `text`, `number`, `bar` (current/max pair), `select` (from enum), `textarea`, `list`, `object`, `hidden`.

### 6.2 Prompt Assembler

Slot-based system — generalizes the current worldbook (22 hardcoded slots → N user-defined slots).

**Slot Definition:**

```typescript
interface PromptSlot {
  id: string;                    // unique within profile
  label: string;                 // human-readable
  scope: PromptScope;            // when this slot is active
  position: number;              // order in final prompt
  template: string;              // content with ${variable} placeholders
  condition?: SlotCondition;     // optional: only inject when condition matches
  source: "profile" | "module";  // origin
}
```

**PromptScope — Generic (not wuxia-specific):**

```typescript
type PromptScope =
  | "always"          // injected in every turn
  | "turn"            // injected in normal turns
  | "session_start"   // injected only on first turn
  | "background_task" // injected for background/subtask AI calls
  | "custom";         // user-defined scope, matched by profile config
```

`main_story`, `world_evolution`, `planning` etc. are NOT framework built-in scopes. They may be used as custom scope values in a wuxia profile, but the framework core assumes only the five generic scopes above.

**Template variables:**

| Variable | Resolves To |
|----------|------------|
| `${state.path.to.field}` | Value from state tree |
| `${profile.name}` | Profile metadata |
| `${history.lastN.N}` | Last N messages (formatted) |
| `${memory.recent}` | Recent memory entries |

### 6.3 Response Parser Config

```typescript
interface ParserConfig {
  parser: "tag-protocol" | "json-structured" | "markdown-blocks" | "passthrough";
  tags?: Record<string, string>;  // maps semantic role → custom tag name
  fallbackParser?: "json-structured" | "passthrough";
  repairEnabled: boolean;
}
```

Example (wuxia profile):
```json
{
  "parser": "tag-protocol",
  "tags": {
    "body": "正文",
    "thinking": "thinking",
    "commands": "命令",
    "memory": "短期记忆"
  },
  "fallbackParser": "json-structured",
  "repairEnabled": true
}
```

### 6.4 Profile

A complete configuration bundle. A profile is everything needed to run a session.

```typescript
interface InteractionProfile {
  id: string;
  name: string;
  description: string;
  version: string;

  schema: StateSchema;
  promptSlots: PromptSlot[];
  promptScopeOrder: PromptScope[];

  parser: ParserConfig;

  modules: string[];       // module IDs (Phase 2+)
  memory: MemoryConfig;
  postHooks: PostHookConfig[];
  ui: UIConfig;
}
```

### 6.5 Domain Module (Phase 2+)

A module is a **pure data configuration package**. It is NOT a code plugin. Modules cannot execute arbitrary code.

This capability is designed for Phase 2+. Phase 1A uses a single profile without module composition.

```typescript
interface DomainModule {
  id: string;
  name: string;
  description: string;
  version: string;
  dependsOn: string[];

  schemaExtensions?: StateSchema;
  promptSlots?: PromptSlot[];
  calibrations?: CalibrationRule[];
  postHooks?: PostHookConfig[];
  uiPanels?: string[];
}
```

### 6.6 Preset Manager (Phase 2+)

Presets are shareable configuration snapshots. This capability is designed for Phase 2+.

---

## 7. Layer 3 — UI (Phase 1B+)

### 7.1 Phase 1B Scope

**Built-in Shell (always present):**
- ChatList (virtual-scrolled message view)
- InputArea (text input + send/stop)
- TopBar (configurable badge display)
- Profile list and switcher
- Notification toasts

**Config-Driven Panels (auto-generated from schema):**
- Any top-level schema object with `ui.panel: true` creates a sidebar entry
- Field widgets rendered from `ui.widget` hints
- No custom React code per domain

**NOT in Phase 1B:**
- Module-contributed custom React components
- Settings shell (profile/prompt editor)
- Preset manager UI
- Complex interactive panels (combat, map, etc.)
- Theme selector (use default theme)

### 7.2 Layout Config

```typescript
interface UIConfig {
  layout: "game" | "chat" | "minimal";
  theme: string;
  panels: {
    left: string[];
    right: string[];
  };
  mobileMenu: string[];
}
```

Three built-in layouts:
- `game` — 3-column (left + center chat + right)
- `chat` — 2-column (sidebar + chat)
- `minimal` — 1-column (chat only)

---

## 8. Minimal Runtime Example

> **Disclaimer:** This example uses a narrative/RPG-style profile (character stats, location, tavern scene) solely because it demonstrates a *rich* schema with writable fields and calibrations in a compact form. This is a demo profile only. It is NOT a framework assumption. The framework must not hardcode narrative, wuxia, RPG, health, mana, world, combat, or story concepts.

### 8.1 Minimal Profile (`minimal-demo.json`)

```json
{
  "id": "minimal-demo",
  "name": "最小演示",
  "version": "1.0.0",
  "schema": {
    "角色": {
      "type": "object",
      "writable": true,
      "ui": { "panel": true, "label": "角色" },
      "properties": {
        "姓名": { "type": "string", "writable": true, "default": "无名", "ui": { "widget": "text", "label": "姓名" } },
        "年龄": { "type": "integer", "writable": true, "default": 25, "minimum": 1, "ui": { "widget": "number", "label": "年龄" } },
        "当前生命": { "type": "integer", "writable": true, "default": 100, "minimum": 0, "calibrate": { "clamp": { "min": 0, "maxField": "角色.最大生命" } }, "ui": { "widget": "bar", "label": "生命" } },
        "最大生命": { "type": "integer", "writable": true, "default": 100, "minimum": 1, "ui": { "widget": "number", "label": "最大生命" } }
      }
    },
    "环境": {
      "type": "object",
      "writable": true,
      "ui": { "panel": true, "label": "环境" },
      "properties": {
        "地点": { "type": "string", "writable": true, "default": "无名小镇", "ui": { "widget": "text", "label": "地点" } },
        "时间": { "type": "string", "writable": true, "default": "清晨", "ui": { "widget": "text", "label": "时间" } }
      }
    }
  },

  "promptSlots": [
    {
      "id": "ai-role",
      "label": "AI角色",
      "scope": "always",
      "position": 1,
      "template": "你是一个互动叙事AI。当前场景：地点=${state.环境.地点}，时间=${state.环境.时间}。",
      "source": "profile"
    },
    {
      "id": "character-context",
      "label": "角色上下文",
      "scope": "always",
      "position": 2,
      "template": "主角：${state.角色.姓名}，年龄=${state.角色.年龄}，生命=${state.角色.当前生命}/${state.角色.最大生命}。",
      "source": "profile"
    },
    {
      "id": "output-format",
      "label": "输出格式",
      "scope": "always",
      "position": 3,
      "template": "请用以下格式回复：\n<正文>\n叙事文本...\n</正文>\n<命令>\n{\"action\": \"set\", \"key\": \"路径\", \"value\": 值}\n</命令>\n<短期记忆>\n摘要\n</短期记忆>",
      "source": "profile"
    }
  ],

  "promptScopeOrder": ["always"],

  "parser": {
    "parser": "tag-protocol",
    "tags": {
      "body": "正文",
      "commands": "命令",
      "memory": "短期记忆"
    },
    "fallbackParser": "json-structured",
    "repairEnabled": true
  },

  "modules": [],

  "memory": {
    "maxRecentEntries": 20
  },

  "postHooks": [
    { "type": "auto-calibration" }
  ],

  "ui": {
    "layout": "game",
    "theme": "ink",
    "panels": {
      "left": ["角色"],
      "right": ["环境"]
    },
    "mobileMenu": ["角色", "环境"]
  }
}
```

### 8.2 Entity Creation

**Input:** User loads `minimal-demo.json`.

**Layer 2 — SchemaEngine** processes the schema and creates default state:

```json
{
  "角色": {
    "姓名": "无名",
    "年龄": 25,
    "当前生命": 100,
    "最大生命": 100
  },
  "环境": {
    "地点": "无名小镇",
    "时间": "清晨"
  }
}
```

This is the `StateTree`. It resides in Layer 1 StateManager.

### 8.3 Context Module Assembly

**Trigger:** User clicks "New Session" with `minimal-demo`.

**Layer 2 — ProfileManager** compiles the final runtime config.

### 8.4 Prompt Pipeline

**Trigger:** User types "我在小镇的酒馆里遇到一个陌生人。"

**Layer 1 — MessageOrchestrator.processTurn()** calls Layer 2 to build context.

**Layer 2 — PromptAssembler** iterates `promptSlots` sorted by position:

1. Resolve slot `ai-role`:
   ```
   你是一个互动叙事AI。当前场景：地点=无名小镇，时间=清晨。
   ```

2. Resolve slot `character-context`:
   ```
   主角：无名，年龄=25，生命=100/100。
   ```

3. Resolve slot `output-format`:
   ```
   请用以下格式回复：
   <正文>
   叙事文本...
   </正文>
   <命令>
   {"action": "set", "key": "路径", "value": 值}
   </命令>
   <短期记忆>
   摘要
   </短期记忆>
   ```

### 8.5 Final Messages Sent to Model

```json
[
  {
    "role": "system",
    "content": "你是一个互动叙事AI。当前场景：地点=无名小镇，时间=清晨。\n\n主角：无名，年龄=25，生命=100/100。\n\n请用以下格式回复：\n<正文>\n叙事文本...\n</正文>\n<命令>\n{\"action\": \"set\", \"key\": \"路径\", \"value\": 值}\n</命令>\n<短期记忆>\n摘要\n</短期记忆>"
  },
  {
    "role": "user",
    "content": "我在小镇的酒馆里遇到一个陌生人。"
  }
]
```

### 8.6 AI Response (mock for testing)

```
<正文>
清晨的阳光透过酒馆斑驳的木窗洒进来，你推开门，一股麦酒和旧木头混合的气味扑面而来。角落里坐着一个披着斗篷的人，他抬起头，露出一张饱经风霜的脸。

"坐。"他指了指对面的空位，声音沙哑而低沉。
</正文>
<命令>
{"action": "set", "key": "环境.地点", "value": "小镇酒馆内"}
</命令>
<短期记忆>
主角在小镇酒馆遇到一个神秘的斗篷陌生人，对方邀请他坐下。
</短期记忆>
```

### 8.7 Response Processing

**Layer 2 — ResponseParser** parses using `tag-protocol`:
- `body`: narrative text
- `commands`: `[{"action":"set","key":"环境.地点","value":"小镇酒馆内"}]`
- `memory`: "主角在小镇酒馆遇到..."

**Layer 1 — CommandProcessor** validates:
- `set 环境.地点 = "小镇酒馆内"` → ✓ path exists, writable, type matches

**Layer 1 — StateManager** applies:
```json
{
  "角色": { "姓名": "无名", "年龄": 25, "当前生命": 100, "最大生命": 100 },
  "环境": { "地点": "小镇酒馆内", "时间": "清晨" }
}
```

### 8.8 Post-Turn Processing

**Layer 1 — PostHookExecutor** runs auto-calibration:
- Check `角色.当前生命`: value=100, clamp rule=[0, 角色.最大生命=100] → OK, no correction.

**Layer 1 — MemoryManager** stores the extracted memory text.

### 8.9 Session Save

**Layer 1 — SessionLifecycle.saveSession()** serializes state + history + memory via Layer 0 Database to IndexedDB.

---

## 9. Failure Handling

The framework must handle failures gracefully. A single failure should not crash the entire turn.

### 9.1 Failure Categories and Default Strategies

| # | Failure | Strategy |
|---|---------|----------|
| 1 | Profile JSON invalid (malformed) | Refuse to load; return error to UI |
| 2 | Schema invalid (missing required fields) | Refuse to load; return validation errors |
| 3 | Schema default missing for required field | Use type-appropriate zero value (`""`, `0`, `[]`, `{}`) |
| 4 | Template variable `${state.X.Y}` cannot resolve (path does not exist) | Replace with empty string `""`; log warning |
| 5 | AI response missing expected tags (e.g., no `<正文>`) | Fall back to `fallbackParser` if configured; otherwise treat entire response as body |
| 6 | Command JSON invalid (malformed) | Skip the command; log warning; preserve raw text |
| 7 | Command path does not exist in schema | Skip the command; log warning |
| 8 | Command targets non-writable field (`writable: false`) | Skip the command; log warning |
| 9 | Command value type mismatch (e.g., string where integer expected) | Skip the command; log warning |
| 10 | Database save fails | Log error; do not block UI; notify user |
| 11 | AI request fails or stream interrupted | Return error to UI; preserve partial response if any; do not lose user input |

### 9.2 General Principles

- **The assistant's raw response text is always preserved** in history, even if parsing fails.
- **Invalid commands are skipped individually** — one bad command does not reject the entire command batch.
- **State is only modified by commands that pass full validation.**
- **Warnings are recorded** in a session diagnostics object that UI can display.
- **The turn always completes** — partial results are better than a crash.

### 9.3 Diagnostics Object

```typescript
interface TurnDiagnostics {
  warnings: Array<{ code: string; message: string; detail?: unknown }>;
  skippedCommands: Array<{ raw: string; reason: string }>;
  parserFallbackUsed: boolean;
  repairApplied: boolean;
}
```

---

## 10. AI Command Safety Boundaries

AI-generated commands are **data mutations only**. The following restrictions are enforced by the CommandProcessor, not by convention or trust.

### 10.1 What Commands CAN Do

- Modify fields that exist in the active profile schema
- Modify fields marked `writable: true`
- Use the five defined actions: `set`, `add`, `push`, `delete`, `sub`

### 10.2 What Commands CANNOT Do

The CommandProcessor MUST reject any command that attempts to:

- Execute code or evaluate expressions
- Call functions or methods
- Access the filesystem
- Trigger network requests
- Modify configuration files (profiles, presets, schemas)
- Modify non-writable fields (`writable: false` or absent)
- Modify paths not declared in the active schema
- Create new top-level schema objects
- Invoke hooks or post-processing
- Access or modify other sessions
- Bypass type validation

### 10.3 Enforcement

These boundaries are enforced at the `validateCommand()` level:

```typescript
function validateCommand(cmd: Command, schema: StateSchema): ValidationResult {
  // 1. Path must resolve to an existing schema node
  // 2. Node must have writable: true
  // 3. Value must match node type (string/number/integer/boolean/array/object)
  // 4. Value must satisfy constraints (min/max/enum/required)
  // Reject everything else.
}
```

This is not optional. Command validation runs on EVERY command before state mutation.

---

## 11. Migration Strategy

### 11.1 Phase Structure

```
Phase 1A: Headless Runtime (no UI)
  └── Minimal closed loop via integration test
  └── No changes to existing domain files

Phase 1B: Minimal UI
  └── ChatList + InputArea + auto-generated panels
  └── Separate entry point; legacy still runs

Phase 2: Framework co-exists with legacy
  └── Wuxia as a profile + modules (config, not code)
  └── N-tier memory, ai-subtask hooks
  └── Module-contributed custom panels

Phase 3: Gradual deprecation
  └── Legacy code paths deprecated as framework covers all features
  └── Legacy removed only after full parity confirmed

Phase 4+: Long-term evolution
  └── New profiles (modern, sci-fi, etc.)
  └── Preset sharing
  └── Full elimination of hardcoded domain code
```

### 11.2 Existing File Policy

**No changes to existing domain files.** This specifically means:

- `hooks/` — no changes
- `models/` — no changes
- `prompts/` — no changes
- `worldTemplates/` — no changes
- `components/` (legacy domain components) — no changes
- Legacy `useGame.ts` logic — no changes

**Minimal entry/build wiring changes are allowed** if required to mount the framework entry point:

- Entry point (`src/framework-main.tsx` or alternative mount)
- Build script (additional entry in `package.json`)
- Vite config (additional entry or alias, only if absolutely necessary)

The legacy app (`App.tsx` → `index.tsx`) must remain fully functional and unchanged.

---

## 12. Phase 1A — Headless Runtime

**Goal:** Prove the minimal closed loop works via integration test. No UI.

### 12.1 Files to Create

```
framework/
  index.ts                          ← Public API exports

  core/
    profile-schema.ts               ← TypeScript types for all config formats
    schema-engine.ts                ← Validate schema, init defaults, run calibrations
    prompt-assembler.ts             ← Iterate slots, resolve template variables, concatenate
    response-parser.ts              ← Config-driven tag protocol parsing
    profile-manager.ts              ← Load/validate profile configs

  engine/
    state-manager.ts                ← Init state tree, apply commands, serialize
    command-processor.ts            ← Parse/validate/execute commands
    message-orchestrator.ts         ← processTurn(): the full turn lifecycle
    memory-manager.ts               ← Push/recent memory (Phase 1A: minimal)
    session-lifecycle.ts            ← Create/save/load sessions

  presets/
    minimal-demo.json               ← Minimal demo profile

  __tests__/
    schema-engine.test.ts
    prompt-assembler.test.ts
    state-manager.test.ts
    command-processor.test.ts
    integration.test.ts             ← Full pipeline test (headless)
```

### 12.2 Phase 1A Does NOT Include

```
Preset Manager
Module Loader
Multi-module dependency merging
N-tier Memory Compression
AI memory summarization
Post-turn ai-subtask hooks
Image Pipeline
Module-contributed custom React components
Preset import/export UI
Wuxia profile migration
Legacy code migration
World evolution hooks
Planning hooks
Any UI code
```

### 12.3 Phase 1A Success Criteria

```
1. minimal-demo profile loads and validates
2. State initializes from schema with correct defaults
3. Prompt assembles correctly (slots resolved, variables substituted)
4. Mock AI response parses correctly (tag protocol)
5. Valid commands apply to state correctly
6. Invalid commands are rejected safely (per Section 10)
7. Invalid commands do not crash the turn (per Section 9)
8. State serializes, session saves to and loads from IndexedDB
9. Full turn lifecycle passes in integration test (using mock AI response)
10. npm run build passes
```

### 12.4 Testing Strategy

**Use fake/mock AI responses for Phase 1A integration test.** Do not depend on a real AI API for CI. The integration test injects a mock `streamChat` that returns a pre-written response. This ensures deterministic, repeatable tests.

```typescript
// integration.test.ts pseudocode
test("full turn lifecycle", async () => {
  // 1. Load profile
  const profile = await profileManager.load("minimal-demo");

  // 2. Create session
  const session = sessionLifecycle.create(profile);

  // 3. Mock AI client
  const mockAI = createMockAI(mockResponseText);

  // 4. Process turn
  const result = await orchestrator.processTurn("user input", { mockAI });

  // 5. Assertions
  expect(result.state["环境"]["地点"]).toBe("小镇酒馆内");
  expect(result.diagnostics.warnings).toHaveLength(0);
  expect(result.history).toHaveLength(2); // user + assistant

  // 6. Save and reload
  const saveId = sessionLifecycle.save(session);
  const loaded = sessionLifecycle.load(saveId);
  expect(loaded.state).toEqual(session.state);
});
```

---

## 13. Phase 1B — Minimal UI

**Goal:** After Phase 1A passes, render a working chat with auto-generated panels.

### 13.1 Files to Create

```
framework/
  ui/
    framework-app.tsx               ← Mount point (separate from App.tsx)
    layout-shell.tsx                ← Profile-driven layout
    config-panel-renderer.tsx       ← Schema → React components

src/
  framework-main.tsx                ← Alternative entry point
```

### 13.2 Phase 1B Success Criteria

```
1. npm run build passes with both legacy and framework entries
2. Framework app mounts at its own route/entry
3. Legacy app (App.tsx) runs unchanged
4. ChatList renders message history from session
5. InputArea sends messages through orchestrator
6. Schema panels auto-render from profile ui hints
7. Basic error display (warnings from diagnostics)
```

---

## 14. Phase 2+ — Long-Term Evolution

Items deferred beyond Phase 1:

```
- N-tier Memory pipeline (Immediate → Short → Mid → Long)
- AI-based memory compression and summarization
- Post-turn ai-subtask hooks (planning, world evolution, etc.)
- Module Loader with dependency resolution and merging
- Preset Manager (import/export/share)
- Module-contributed custom React components
- Wuxia profile + 8 modules as JSON config packages
- Image Pipeline integration
- Settings shell (profile/preset/slot editor UI)
- Theme selector
- Multi-profile switching at runtime
- Novel decomposition as optional module
```

---

## 15. Risks and Mitigations

| Risk | Mitigation |
|------|------------|
| Schema complexity — JSON Schema + extensions become unwieldy | Start with minimal schema; only add extensions as needed |
| Template variable resolution performance | Cache resolved values; only re-resolve on state change |
| Config file size — wuxia profile + 8 modules could be large | Lazy-load modules; compress stored configs (Phase 2+) |
| Response parser generalization breaks existing parse logic | Keep existing parser intact; new parser delegates/reuses core tag extraction |
| Parallel framework causes import conflicts with legacy | Separate entry point; framework only imports from `services/` and `utils/`, never from `hooks/` or `components/` |
| Phase 1 feels like "yet another architecture" without visible progress | Integration test serves as the demo; Phase 1B delivers visible UI |
| Test-first approach feels slow initially | Integration test with mock AI catches design flaws before UI code is written |

---

## 16. Success Criteria Summary

### Phase 1A (Headless Runtime)

| # | Criterion | Verification |
|---|-----------|-------------|
| 1 | `npm run build` passes | CI |
| 2 | Profile loads and validates | Unit test |
| 3 | State initializes from schema | Unit test |
| 4 | Prompt assembles with variable resolution | Unit test |
| 5 | Mock AI response parses via tag protocol | Unit test |
| 6 | Valid commands apply to state | Unit test |
| 7 | Invalid commands rejected safely | Unit test |
| 8 | Session saves to and loads from IndexedDB | Integration test |
| 9 | Full turn lifecycle with mock AI | Integration test |
| 10 | Legacy app unchanged and functional | Manual |

### Phase 1B (Minimal UI)

| # | Criterion | Verification |
|---|-----------|-------------|
| 1 | Both legacy and framework entries build | CI |
| 2 | ChatList + InputArea functional | Manual |
| 3 | Auto-generated schema panels render | Manual |
| 4 | Basic error/warning display | Manual |

### Long-Term

| # | Criterion |
|---|-----------|
| 1 | Wuxia feature-complete as a JSON profile + modules |
| 2 | Legacy `useGame.ts` no longer required for wuxia sessions |
| 3 | New profile (different genre) functional without code changes |
| 4 | All legacy domain code deprecated and removable |
