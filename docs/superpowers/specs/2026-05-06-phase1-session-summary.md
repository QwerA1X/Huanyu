# Phase 1 Session Summary — 2026-05-06

**Purpose:** This document captures the complete state of Phase 1 (A/B/C) at completion, so a new session can pick up Phase 2 without re-exploring the codebase.

---

## 1. What Was Built

### Phase 1A — Headless Runtime (COMPLETE)

11 TypeScript files, 4,231 lines. Pure headless runtime with zero UI dependencies.

**Core types** (`framework/core/profile-schema.ts`, 434 lines, 43 types):
- `StateTree`, `FieldDefinition`, `StateSchema` — schema-driven state definition
- `InteractionProfile` — root config object (schema + promptSlots + parser + ui)
- `Command` (action/key/value), `ValidationError`, `ExecutionResult`
- `TurnResult` — aggregate output of one AI turn (bodyText + state + diagnostics)
- `Session`, `Message`, `MemoryEntry`
- `AICompletionClient`, `FrameworkDB` — abstract transport interfaces

**Schema Engine** (`framework/core/schema-engine.ts`, 1070 lines):
- `validateSchema()` / `validateProfile()` — recursive validation with error/warning separation
- `initDefaults()` — builds default StateTree from schema (recursive, with zero-value fallback)
- `resolveSchemaPath()` — dot-notation path resolution against schema
- `validateValue()` — runtime value validation (type, format, numeric, enum, object/array recursion)
- `runCalibrations()` — Phase 1A: clamp only (sync silently skipped)
- `serializeState()` / `deserializeState()` — sorted-key JSON with validation

**Prompt Assembler** (`framework/core/prompt-assembler.ts`, 352 lines):
- `assemblePrompt()` — iterates slots by position, filters by scope + condition, interpolates `${state.xxx}`, `${profile.xxx}`, `${history.lastN.N}`, `${memory.recent}`

**Response Parser** (`framework/core/response-parser.ts`, 504 lines):
- `parseResponse()` — dispatches to 4 parser types: tag-protocol, json-structured, markdown-blocks, passthrough
- Fallback chain with JSON repair support
- Full-width bracket normalization for Chinese tag names

**Engine files:**
- `state-manager.ts` (330 lines) — immutable state tree, applyCommandToState (set/add/sub/push/delete)
- `command-processor.ts` (251 lines) — Section 10 safety: validateCommand, executeCommands (per-command skip)
- `message-orchestrator.ts` (352 lines) — processTurn() 9-step pipeline, TurnResult never throws
- `session-lifecycle.ts` (101 lines) — createSession, saveSession, loadSession via FrameworkDB

**Tests:** 36 tests in 10 groups (originally 33 in 8 groups, +3 added in Phase 1C)

**Key design decisions:**
- TurnResult never throws — errors captured in diagnostics.warnings
- Invalid commands skipped individually
- Auto-calibration bypasses writable check (framework post-processing)
- Phase 1A uses only fake DB + mock AI (no real I/O)
- Profile is pure JSON config — modules are data packages, not code plugins

### Phase 1B — Minimal UI (COMPLETE)

5 new files, 293 lines of React/TSX. Zero legacy modifications.

**Entry points:**
- `framework.html` — separate HTML page, Vite-served at `/framework.html`
- `framework-main.tsx` — ReactDOM.createRoot on `#framework-root`

**UI components:**
- `framework/ui/framework-app.tsx` (74 lines) — loads minimal-demo profile, creates session, wires mock deps, calls processTurn(), holds diagnostics state, uses sessionRef for stale-closure safety
- `framework/ui/layout-shell.tsx` (163 lines) — two-column layout: ChatList (left) + ConfigPanel (right, hidden on mobile). Message history, input area, loading/error states, DiagnosticsPanel
- `framework/ui/config-panel-renderer.tsx` (86 lines) — auto-renders panels from profile.ui.panels, FormatValue for each field type

**Verified behavior:**
- User types → mock AI responds → bodyText displayed in ChatList
- Commands in mock response update state → ConfigPanel shows new values
- History accumulates across turns
- Legacy app (`/`, `/index.html`) still loads unchanged

### Phase 1C — Cleanup & Stabilization (COMPLETE)

5 small fixes, 3 new tests (36 total).

**Changes:**
1. **Diagnostics display** — collapsible `DiagnosticsPanel` in layout-shell.tsx with warning count badges (yellow/orange/blue), expanded view shows each warning/skipped/fallback detail
2. **Stale session closure** — `sessionRef` in framework-app.tsx, handleSend uses `sessionRef.current`, useCallback deps reduced
3. **Production multi-page build** — vite.config.ts rollupOptions.input now includes both `index.html` and `framework.html`; build outputs `dist/framework.html` + `dist/assets/framework-*.js`
4. **session_start scope test** — verifies slot included on first turn, excluded on second, recorded in skippedSlots
5. **Dead fixture wire-up** — invalid-path.txt and non-writable.txt now used in tests

---

## 2. Current File Inventory

### Framework source (never committed, untracked)

```
framework/
  core/
    profile-schema.ts         434 lines   43 type definitions
    schema-engine.ts         1070 lines   validation, init, path, calibration, serialization
    prompt-assembler.ts       352 lines   slot-based prompt assembly
    response-parser.ts        504 lines   4 parsers + fallback chain
  engine/
    state-manager.ts          330 lines   immutable state tree, command application
    command-processor.ts      251 lines   Section 10 safety, batch execution
    message-orchestrator.ts   352 lines   processTurn() 9-step pipeline
    session-lifecycle.ts      101 lines   create/save/load sessions
  ui/
    framework-app.tsx          74 lines   top-level: profile load, session, deps, processTurn
    layout-shell.tsx          163 lines   ChatList + InputArea + DiagnosticsPanel
    config-panel-renderer.tsx  86 lines   auto-rendered config panels from profile
  __tests__/
    integration.test.ts       897 lines   36 tests, 10 groups
    helpers/fake-db.ts         28 lines   in-memory FrameworkDB
    helpers/mock-ai.ts         63 lines   configurable mock AI client
    fixtures/
      minimal-demo.json        81 lines   Chinese demo profile
      mock-responses/
        success.txt                        valid tag-protocol response
        malformed-command.txt              mixed valid/invalid commands
        no-tags.txt                        plain text (fallback trigger)
        invalid-path.txt                   command with nonexistent path
        non-writable.txt                   command targeting readonly field

framework.html                13 lines   Phase 1B/1C HTML entry
framework-main.tsx            16 lines   ReactDOM entry point
```

### Modified legacy files (pre-existing, NOT from Phase 1)

```
vite.config.ts                +4 lines   Phase 1C: multi-page build input
```

All other legacy diffs (hooks/, models/, components/, App.tsx) are from commit `f5734e4` (UI modernization) — unrelated to framework.

---

## 3. Commands

```bash
npm run dev              # Vite dev server (port 3000)
                         # Legacy app: http://localhost:3000/
                         # Framework:  http://localhost:3000/framework.html
npm run build            # Production build → dist/index.html + dist/framework.html
npm test                 # vitest run → 36 tests
npm run test:watch       # vitest watch mode
npx tsc --noEmit -p tsconfig.test.json   # Type-check framework
```

---

## 4. Architecture (4 Layers)

```
Layer 3 (UI)            → framework/ui/* (Phase 1B+)
Layer 2 (Configuration) → profile-schema, schema-engine, prompt-assembler, response-parser
Layer 1 (Engine)        → state-manager, command-processor, message-orchestrator, session-lifecycle
Layer 0 (Transport)     → AICompletionClient (interface), FrameworkDB (interface)
                          Currently: mock AI + fake DB
                          Phase 2: real AI API + real IndexedDB
```

**Dependency injection:** Layer 1 receives Layer 0 deps via `OrchestratorDeps { aiClient, db }`. Tests inject mocks; Phase 2 injects real implementations.

---

## 5. Known Limitations (Phase 2 Considerations)

| Limitation | Detail |
|------------|--------|
| Mock AI only | `createMockAI()` returns fixed response; no real LLM integration |
| Fake DB only | `createFakeDB()` is in-memory; sessions lost on page reload |
| Dev-only framework.html | Works in dev + prod build, but shares chunk structure with legacy app |
| No mobile panel view | Right panel hidden on mobile (`hidden md:block`) |
| No streaming | `completeChat()` returns full response; no token streaming |
| No real profile switching | `minimal-demo.json` hardcoded in framework-app.tsx |
| No profile editor | Read-only config panels |
| No multi-tier memory | Flat `MemoryEntry[]` ring buffer, no compression/summarization |
| Memory archive not wired | `memoryArchive` field flag exists but not tested end-to-end |

---

## 6. CRITICAL Constraints (Still Active)

### NEVER Modify
```
hooks/useGame.ts       hooks/useGame/*        hooks/*.ts
models/*.ts            prompts/core/*         prompts/*
components/*           data/*.ts              types.ts (root barrel)
App.tsx                index.tsx              index.html
services/dbService.ts  services/ai/chatCompletionClient.ts
services/ai/storyResponseParser.ts
```

### NEVER Import From (Barrel Contamination)
```
services/aiService.ts
services/ai/text/index.ts
types.ts (root barrel)
```

### Framework May Import From (Leaf Files Only)
```
utils/jsonRepair.ts
utils/tokenEstimate.ts
utils/id.ts
```

### NOT in Phase 2 Scope (yet)
```
Module Loader, Preset Manager, Wuxia migration,
Image Pipeline, Theme system, Complex settings editor
```

---

## 7. Phase 2 Entry Point

**Goal:** Replace mock AI with real AI API, replace fake DB with real IndexedDB, verify the full closed loop works with real I/O.

**Likely approach:**
1. Write an `AICompletionClient` implementation wrapping the existing `services/ai/chatCompletionClient.ts` (adapter pattern — don't modify the service directly)
2. Write a `FrameworkDB` implementation wrapping IndexedDB
3. Inject real deps into `FrameworkApp` via `OrchestratorDeps`
4. Add tests for real client implementations
5. Consider streaming support in the UI

**Before starting Phase 2:**
- Read this document
- Read the design doc: `docs/superpowers/specs/2026-05-05-ai-interaction-framework-design.md`
- Review the Phase 1B plan: `docs/superpowers/plans/2026-05-06-phase1b-minimal-ui.md`
- Run `npm test` and `npx tsc --noEmit -p tsconfig.test.json` to verify baseline
- Phase 2 needs its own design doc before implementation
