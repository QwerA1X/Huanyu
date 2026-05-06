# Lu_One (寰宇沙盘) — AI Interaction Framework

## Project Identity

Lu_One is being transformed from a hardcoded wuxia narrative game into a **generic, config-driven personal AI interaction framework**. Wuxia is merely the default profile preset — the framework core must remain domain-agnostic.

## Phase Status (2026-05-06)

### Phase 1A — Headless Runtime: COMPLETE

11 framework files (4,231 lines TS), 36 tests, 0 legacy modifications.

The minimal closed loop works: **Profile JSON → Schema → State → Prompt Assembly → Mock AI → Parse Response → Validate Commands → Apply State → Calibration → Save/Load Session → TurnResult**.

### Phase 1B — Minimal UI: COMPLETE

5 UI files (293 lines TSX). ChatList + InputArea + auto-generated config-driven panels. Separate entry point (`framework.html` / `framework-main.tsx`). Zero legacy modifications.

### Phase 1C — Cleanup & Stabilization: COMPLETE

Diagnostics display, stale-closure fix, production multi-page build, session_start scope test, dead fixtures wired. 3 new tests (36 total).

**Full session summary:** `docs/superpowers/specs/2026-05-06-phase1-session-summary.md`

### Phase 2 — Real I/O Integration: COMPLETE

8 files (664 lines TS/TSX), 23 new tests (59 total), 0 legacy modifications.

Real AI client (`framework/transport/ai-client.ts`) with mock + OpenAI-compatible modes. Real IndexedDB persistence (`framework/transport/framework-db.ts`) with separate `LuOneFrameworkDB`. Runtime settings (`framework/transport/runtime-settings.ts`). UI wired with Mock/Real toggle, AI config panel, session list/load/new, save indicator.

**Design doc:** `docs/superpowers/specs/2026-05-06-phase2-real-runtime-integration.md`

## Architecture (4 Layers)

```
Layer 3 (UI)            → Phase 1B+
Layer 2 (Configuration) → profile-schema, schema-engine, prompt-assembler, response-parser
Layer 1 (Engine)        → state-manager, command-processor, message-orchestrator, session-lifecycle
Layer 0 (Transport)     → AI Client, Database, File I/O (legacy services/ reused, not modified)
```

## Framework Files (Phase 1)

```
framework/
  core/
    profile-schema.ts       — 43 type definitions (zero imports, pure types)
    schema-engine.ts        — validateSchema, validateProfile, initDefaults, resolveSchemaPath,
                               validateValue, runCalibrations, serializeState, deserializeState
    prompt-assembler.ts     — assemblePrompt, ${state.xxx}, ${profile.xxx}, slot scope/condition
    response-parser.ts      — tag-protocol, json-structured, markdown-blocks, passthrough, fallback
  engine/
    state-manager.ts        — initState, getSnapshot, applyCommandToState (set/add/sub/push/delete)
    command-processor.ts    — parseCommands, validateCommand, executeCommands (Section 10 safety)
    message-orchestrator.ts — processTurn() 9-step pipeline, TurnResult never throws
    session-lifecycle.ts    — createSession, saveSession, loadSession (FrameworkDB interface)
  ui/
    framework-app.tsx       — top-level: loads profile, creates session, wires deps, calls processTurn
    layout-shell.tsx        — ChatList + InputArea + DiagnosticsPanel + ConfigPanel layout
    config-panel-renderer.tsx — auto-renders panels from profile.ui.panels
  __tests__/
    fixtures/minimal-demo.json
    fixtures/mock-responses/   (5 .txt mock AI responses)
    helpers/fake-db.ts         — in-memory FrameworkDB
    helpers/mock-ai.ts         — configurable mock AI client
    integration.test.ts        — 36 tests, 10 groups
framework.html              — Phase 1B HTML entry (separate from index.html)
framework-main.tsx          — Phase 1B ReactDOM entry (separate from index.tsx)
```

## Build & Test Commands

```bash
npm run dev          # Vite dev server (port 3000)
                     #   Legacy app: http://localhost:3000/
                     #   Framework:  http://localhost:3000/framework.html
npm run build        # Vite production build → dist/index.html + dist/framework.html
npm test             # vitest run (36 framework tests)
npm run test:watch   # vitest watch mode
npx tsc --noEmit -p tsconfig.test.json   # Type-check framework
```

## CRITICAL Constraints

### NEVER Modify These Legacy Files
```
hooks/useGame.ts       hooks/useGame/*        hooks/*.ts
models/*.ts            prompts/core/*         prompts/*
components/*           data/*.ts              types.ts (root barrel)
App.tsx                index.tsx              index.html
services/dbService.ts  services/ai/chatCompletionClient.ts
services/ai/storyResponseParser.ts
```

### NEVER Import From These (Barrel Contamination)
```
services/aiService.ts          → re-exports wuxia text pipeline
services/ai/text/index.ts      → re-exports storyResponseParser
types.ts (root barrel)         → re-exports all 17 model files
```

### Framework May Import From (Leaf Files Only)
```
utils/jsonRepair.ts        → parseJsonWithRepair()
utils/tokenEstimate.ts     → estimateTokens()
utils/id.ts                → generateId()
```

### NEVER Implement in Phase 2 (without design doc)
```
Module Loader, Preset Manager, N-tier Memory, AI subtask hooks,
Image Pipeline, Wuxia migration, Theme system, Settings editor
```

## tsconfig Strictness

`tsconfig.json` has `noUncheckedIndexedAccess: true`. All Record key access returns `T | undefined`. Array index access returns `T | undefined`. Must guard or assert.

## Dependency Injection Pattern

Layer 1 receives Layer 0 dependencies via `OrchestratorDeps`, never imports them directly:

```typescript
interface OrchestratorDeps {
  aiClient: AICompletionClient;
  db: FrameworkDB;
}
```

Tests inject mocks; production injects real implementations (Phase 1B+).

## Test Infrastructure

- Runner: vitest (configured in vitest.config.ts)
- Environment: node (headless, no DOM)
- DB: fake-db.ts (in-memory Map)
- AI: mock-ai.ts (fixed/sequenced/failing responses)
- Fixtures: fs.readFileSync + JSON.parse (no resolveJsonModule)

## Session Governance (Master Agent Rules)

The master agent is the sole controller of each session. These rules apply to every task.

### Master Agent Responsibilities

- Understand the user's real goal (not just the literal request)
- Decompose tasks into discrete steps
- Assign subagents with clear, bounded scope
- Review and validate all subagent outputs before accepting them
- Summarize findings and present conclusions to the user
- Gate phase transitions — never proceed to next phase without explicit approval
- Prevent scope creep — reject or flag work outside the current phase scope
- Prevent file conflicts — never assign two subagents to the same file simultaneously
- Maintain a single source of truth for the current plan

### Subagent Rules

Subagents may: analyze, review, implement files, design tests, assess risk, suggest fixes.

Subagents may NOT: expand scope beyond their assignment, bypass the master agent, proceed to next phase on their own, or modify files not in their assignment.

### Pre-Task Disclosure (REQUIRED)

Before starting any new task, the master agent must state:

```
1. Task goal
2. What is allowed in this task
3. What is forbidden in this task
4. Whether subagents are needed
5. Each subagent's specific responsibility (if used)
6. Master agent will review and summarize all outputs
```

## Key Design Decisions

1. **TurnResult never throws** — all errors captured in diagnostics.warnings
2. **Invalid commands skipped individually** — one bad command does not reject the batch
3. **Auto-calibration bypasses writable check** — calibration is framework post-processing, not AI-driven mutation
4. **Phase 1 uses fake DB + mock AI** — real I/O deferred to Phase 2
5. **Profile is pure JSON config** — modules are data packages, not code plugins
6. **Separate entry points** — framework.html/framework-main.tsx independent from index.html/index.tsx
