# Phase 2 Design — Real Runtime Integration

**Date:** 2026-05-06
**Status:** Design (not implemented)
**Depends on:** Phase 1C complete (36 tests passing, framework.html working with mock deps)

---

## 1. Summary

Phase 2 replaces the two mock Layer 0 dependencies — mock AI and fake DB — with real implementations:

1. **Real AI API integration** — an `AICompletionClient` that calls a real LLM endpoint
2. **Real IndexedDB persistence** — a `FrameworkDB` that persists to browser IndexedDB

No other extensions. No wuxia migration, no module loader, no preset manager, no profile editor, no theme system, no image pipeline. The Phase 1 framework core (types, schema-engine, prompt-assembler, response-parser, state-manager, command-processor, message-orchestrator, session-lifecycle) remains unchanged.

---

## 2. Current State (Phase 1C Baseline)

```
mock AI            → createMockAI() returns fixed Chinese demo response
fake DB            → createFakeDB() is in-memory Map, lost on page reload
minimal-demo.json  → hardcoded Chinese profile, loaded via static import
framework.html     → Vite-served at /framework.html (dev + prod build)
diagnostics        → visible in collapsible DiagnosticsPanel
36 tests           → all passing (vitest, node environment)
production build   → outputs dist/index.html + dist/framework.html
legacy app         → untouched (no framework imports, no framework modifications)
```

**Dependency injection point:** `OrchestratorDeps { aiClient, db }` already exists. Phase 1C injects mocks; Phase 2 injects real implementations. Zero core changes needed.

**AI Completion interface (existing):**
```typescript
interface AICompletionClient {
  completeChat(messages: Message[], config?: AIConfig): Promise<string>;
}
interface AIConfig {
  model?: string;
  temperature?: number;
  maxTokens?: number;
}
```

**FrameworkDB interface (existing):**
```typescript
interface FrameworkDB {
  save(key: string, value: unknown): Promise<void>;
  load<T>(key: string): Promise<T | null>;
  delete(key: string): Promise<void>;
  list(prefix: string): Promise<Array<{ key: string; updatedAt: number }>>;
}
```

---

## 3. Real AI Integration Design

### 3.1 Strategy: New Framework Transport Adapter

**Do NOT modify or import from `services/ai/chatCompletionClient.ts`.** That file is part of the legacy wuxia pipeline and is on the NEVER MODIFY list. Instead, create a new, minimal AI client as a framework transport:

```
framework/transport/ai-client.ts
```

This keeps the framework AI path clean and prevents accidental contamination from legacy COT, story pipeline, worldbook, or image generation logic.

### 3.2 API: Minimal `completeChat`

The real AI client implements `AICompletionClient.completeChat(messages, config)`:

- Accept `Message[]` (system + history + user — already built by the orchestrator)
- Accept optional `AIConfig` (model, temperature, maxTokens)
- Return `Promise<string>` (full response text)
- **Phase 2: non-streaming only.** Streaming adds UI complexity (token-by-token rendering, abort handling, partial parse) that belongs in Phase 2.1 or later.

### 3.3 AI Provider Selection

The runtime settings (see Section 5) determine the provider. The AI client reads settings and routes accordingly:

```
provider: "openai-compatible"  → POST {baseUrl}/v1/chat/completions
provider: "mock"               → return fixed response (current behavior)
```

Phase 2 implements one real path (OpenAI-compatible API) plus the existing mock path for testing and fallback.

### 3.4 Configuration Source

AI config comes from `RuntimeSettings` (see Section 5), not from the profile JSON. The profile defines the interaction schema; the settings define *how* to call the AI.

Fields passed per request:
- `model` — from settings (e.g., `deepseek-chat`, `gpt-4o-mini`)
- `temperature` — from settings (default 0.7)
- `maxTokens` — from settings (default 4096)

### 3.5 API Key Handling

API key is read from `RuntimeSettings.apiKey`. The settings store (IndexedDB or localStorage) holds the key. The key is sent as `Authorization: Bearer <key>` header.

**Risk mitigation:**
- Key stored in IndexedDB (same origin, not accessible cross-origin)
- Never logged to console or diagnostics
- Masked in UI (password-style input)
- Optional: read from `process.env.GEMINI_API_KEY` as fallback (already defined in vite.config.ts)

### 3.6 CORS / Base URL

The AI client calls external APIs directly from the browser via `fetch()`. This requires:
- The provider's API to support CORS (most do), OR
- A Vite dev proxy (add to vite.config.ts if needed)

Base URL is configurable in settings. Default: `https://api.openai.com` (user replaces with their provider).

### 3.7 Failure Handling

Failures follow the existing orchestrator pattern — `processTurn()` already wraps the AI call in try/catch and returns a `TurnResult` with `code: 'ai_call_failed'` diagnostic. The real AI client throws on:
- Network failure (`TypeError: Failed to fetch`)
- Non-2xx HTTP status (4xx auth error, 5xx server error, 429 rate limit)
- Invalid JSON response body

Each thrown error includes the HTTP status and response body snippet for diagnostics.

### 3.8 What Phase 2 Does NOT Do

```
NO streaming (completeChat returns full string)
NO COT / chain-of-thought extraction
NO worldbook / lore injection
NO image generation
NO planning / subtask hooks
NO legacy story pipeline
NO modification of services/ai/*
```

---

## 4. Real IndexedDB Integration Design

### 4.1 Strategy: New Framework Transport

Create a new file — do NOT modify `services/dbService.ts` (on NEVER MODIFY list):

```
framework/transport/framework-db.ts
```

### 4.2 Database Identity

| Property | Value |
|----------|-------|
| Database name | `LuOneFrameworkDB` |
| Version | `1` |
| Object store | `kv` |
| Key path | `key` (string, out-of-line keys) |
| Index | `updatedAt` (for listing by recency) |

**Deliberately separate from the legacy `WuxiaGameDB`** to prevent schema conflicts and data pollution.

### 4.3 Key Format

```
session:<uuid>      → Session object
profile:<id>        → InteractionProfile object (Phase 2 optional)
settings:<id>       → RuntimeSettings object
```

The `kv` store uses the key directly; no separate stores per type. This matches the existing `FrameworkDB` interface which takes a `key: string` parameter.

### 4.4 Operations

```typescript
// Implement FrameworkDB interface
save(key, value)    → store.put({ key, value, updatedAt: Date.now() })
load<T>(key)        → store.get(key), return .value or null
delete(key)         → store.delete(key)
list(prefix)        → store.getAll(), filter by key.startsWith(prefix),
                       return { key, updatedAt }[]
```

### 4.5 Profile Storage (Optional Phase 2)

Profile save/load/list/delete via `profile:<id>` keys is **optional** in Phase 2. The MVP hardcodes `minimal-demo.json` via static import (unchanged from Phase 1B). If time permits, add profile persistence as a stretch goal — but the acceptance criteria do not require it.

### 4.6 Migration from Fake DB

The `FrameworkDB` interface is already the contract. No migration needed — `framework-app.tsx` switches from `createFakeDB()` to `createFrameworkDB()` at the injection point:

```typescript
// Phase 1C (current)
const dbRef = useRef(createFakeDB());

// Phase 2 (new)
const dbRef = useRef(await createFrameworkDB());
```

### 4.7 Version Upgrade Strategy

For Phase 2: single version (v1). No upgrade path needed yet.

Future-proofing: `createFrameworkDB()` accepts an optional version number. On `upgradeneeded`, the implementation drops and recreates the object store (simple enough for a key-value store). When Phase 3+ adds new stores or indexes, increment the version and add upgrade logic.

### 4.8 Save Failure Handling

IndexedDB write failures (quota exceeded, private browsing restrictions, transaction abort) are caught and surfaced through the existing orchestrator path — `saveSession()` already throws, and `processTurn()` already catches it and records `code: 'session_save_failed'` in diagnostics.

---

## 5. Runtime Settings Design

### 5.1 Minimum Settings Schema

```typescript
interface RuntimeSettings {
  id: string;                    // "default"
  provider: "mock" | "openai-compatible";
  baseUrl: string;               // "https://api.openai.com"
  model: string;                 // "gpt-4o-mini"
  apiKey: string;                // "sk-..."
  temperature: number;           // 0.7
  maxTokens: number;             // 4096
}
```

### 5.2 Storage Choice: IndexedDB + localStorage Fallback

| Option | Chosen? | Reason |
|--------|---------|--------|
| IndexedDB | **Primary** | Already implementing FrameworkDB; reuse for settings |
| localStorage | Fallback | Simpler, but string-only and synchronous |
| env vars | Read-only default | vite.config.ts `define` provides build-time defaults |
| Inline config | No | Can't persist across reloads |

Settings stored as `settings:default` in FrameworkDB. On first load, if no settings exist, create defaults with `provider: "mock"` (preserving Phase 1C behavior).

### 5.3 No Complex Settings UI

Phase 2 provides a minimal settings form in the existing right panel (or a collapsible section). No settings page, no preset manager, no theme editor. Just a few text inputs and a save button.

---

## 6. UI Changes

### 6.1 Allowed Changes

| Change | Description |
|--------|-------------|
| Mock/Real mode toggle | Dropdown or toggle in layout shell header |
| AI config inputs | baseUrl, model, apiKey, temperature, maxTokens — collapsible section |
| New Session button | Creates fresh session, confirmed by user |
| Load Session dropdown | Lists saved sessions by key, loads on select |
| Save indicator | Shows "Saved" / "Save failed" based on TurnResult.sessionSaved |
| Error display | Already exists in layout-shell.tsx, wire AI errors through |

### 6.2 Forbidden Changes

```
NO Profile editor
NO Preset manager
NO Theme system
NO Prompt slot editor
NO Mobile-specific panels (beyond existing hidden-on-mobile behavior)
NO Complex settings page
NO Wuxia-specific UI elements
```

### 6.3 Implementation Approach

Add props to `LayoutShell` for:
- `onNewSession: () => void`
- `onLoadSession: (id: string) => void`
- `sessions: Array<{ key: string; updatedAt: number }>`
- `sessionSaved: boolean | null`
- `settings: RuntimeSettings`
- `onSaveSettings: (s: RuntimeSettings) => void`

The `FrameworkApp` component manages session list, settings state, and wires the real deps.

---

## 7. Data Flow (Real Runtime)

```
User Input
  │
  ▼
FrameworkApp.handleSend()
  │
  ▼
LayoutShell → onSend(userInput)
  │
  ▼
MessageOrchestrator.processTurn(userInput, session, profile, deps)
  │
  ├─ 1. PromptAssembler.assemblePrompt(profile, context)
  │     └─ systemPrompt (string)
  │
  ├─ 2. Build message list: [system, ...history.slice(-20), user]
  │
  ├─ 3. RealAIClient.completeChat(messages, config)
  │     └─ POST {baseUrl}/v1/chat/completions
  │        Header: Authorization: Bearer {apiKey}
  │        Body: { model, messages, temperature, max_tokens }
  │        → response.choices[0].message.content
  │
  ├─ 4. ResponseParser.parseResponse(rawText, profile.parser)
  │     └─ { body, commands, memory, diagnostics }
  │
  ├─ 5. CommandProcessor.executeCommands(commands, schema, state)
  │     └─ { state, applied, skipped }
  │
  ├─ 6. runCalibrations(state, schema)
  │     └─ clamp corrections applied
  │
  ├─ 7. Update session (history, memory, state, updatedAt)
  │
  ├─ 8. FrameworkDB.save("session:<id>", session)
  │     └─ IndexedDB: kvStore.put({ key, value: session, updatedAt })
  │
  └─ 9. Return TurnResult { bodyText, state, diagnostics, sessionSaved }
  │
  ▼
FrameworkApp updates state
  │
  ▼
LayoutShell re-renders: ChatList + ConfigPanel + DiagnosticsPanel
```

---

## 8. File Plan

### 8.1 New Files

```
framework/transport/
  ai-client.ts              ~80 lines    RealAIClient implements AICompletionClient
  framework-db.ts           ~80 lines    FrameworkDB over IndexedDB
  runtime-settings.ts       ~40 lines    RuntimeSettings type + load/save helpers
```

### 8.2 Modified Files

```
framework/ui/framework-app.tsx    Wire real deps, session management, settings
framework/ui/layout-shell.tsx     Add session controls, settings form, mode toggle
framework/__tests__/
  helpers/mock-fetch.ts           (new) Mock fetch for AI client tests
  helpers/fake-indexeddb.ts       (new) Minimal IndexedDB shim for tests
  integration.test.ts             Add real-client, real-db, and settings tests
```

### 8.3 NOT Modified

```
framework/core/*              Unchanged
framework/engine/*            Unchanged (except session-lifecycle may add listSessions)
vite.config.ts                Unchanged (unless dev proxy needed for CORS)
package.json                  Unchanged (no new dependencies)
tsconfig.json, tsconfig.test.json   Unchanged
```

### 8.4 Dependencies

No new npm packages. The real AI client uses the browser's native `fetch()`. IndexedDB uses the browser's native `indexedDB` API. Both are available in all modern browsers.

---

## 9. Testing Plan

### 9.1 Unit Tests: Real AI Client (`ai-client.test.ts`)

```
- builds correct OpenAI-compatible request body
- sends Authorization header with apiKey
- parses successful response (choices[0].message.content)
- throws on non-2xx status with status code in message
- throws on network error
- throws on malformed response JSON
- respects AIConfig overrides (model, temperature, maxTokens)
- mock provider returns fixed response (no network call)
```

Tests use a mock `fetch` (global `fetch` mocked via vitest) — no real API key needed.

### 9.2 Unit Tests: FrameworkDB (`framework-db.test.ts`)

```
- save() stores value and retrieves via load()
- load() returns null for missing key
- delete() removes key
- list(prefix) returns matching keys with updatedAt
- list(prefix) excludes non-matching keys
- survives multiple save/load round-trips
- handles empty string values
- handles large objects
```

Tests run against fake-indexeddb (an in-memory IndexedDB shim for Node) or a minimal custom shim that mirrors the IndexedDB API surface enough to test the adapter logic.

### 9.3 Unit Tests: Runtime Settings (`runtime-settings.test.ts`)

```
- loadSettings returns defaults when no settings stored
- saveSettings + loadSettings round-trip
- settings key is "settings:default"
```

### 9.4 Integration Tests (add to `integration.test.ts`)

```
- full turn with real AI client (mock fetch) produces TurnResult
- full turn with real DB persists session across create/save/load
- session list shows all saved sessions
- settings toggle switches between mock and real provider
```

### 9.5 Regression Gates

```
☐ All 36 existing tests still pass
☐ npm test exits 0
☐ npx tsc --noEmit -p tsconfig.test.json exits 0
☐ npm run build exits 0
☐ dist/framework.html exists in build output
☐ No legacy file modified (git diff --name-only excludes framework/ + docs/)
```

---

## 10. Risks

| Risk | Severity | Mitigation |
|------|----------|------------|
| API key exposure in browser | High | Key stored in IndexedDB (same-origin); never logged; masked in UI; user education that key lives client-side |
| CORS rejection from AI provider | Medium | Configurable baseUrl; Vite dev proxy as fallback; document which providers support browser CORS |
| Streaming complexity if added prematurely | Medium | Explicitly deferred to Phase 2.1+; Phase 2 is non-streaming only |
| Accidental import from legacy AI pipeline | Medium | New file `framework/transport/ai-client.ts` with zero imports from `services/`; code review gate |
| IndexedDB unavailable (private browsing in some browsers) | Medium | Feature-detect IndexedDB; fall back to in-memory fake DB with warning diagnostic |
| IndexedDB quota exceeded | Low | Catch and surface via `session_save_failed` diagnostic |
| Session format changes break old saved sessions | Low | Single schema version in Phase 2; future-proof with version field in session object |
| UI scope creep (profile editor, theme system, etc.) | Medium | Acceptance criteria gate; PR review rejects scope violations |
| `vite.config.ts` defines `GEMINI_API_KEY` — user confusion | Low | Framework doesn't read env vars by default; user opts in via settings |

---

## 11. Acceptance Criteria

1. **Framework UI can switch between mock and real AI mode** — toggle in layout shell
2. **User can configure AI provider** — baseUrl, model, apiKey, temperature, maxTokens inputs
3. **User can send a message to a real model** — completeChat → POST to provider → parse response → display bodyText
4. **Response is parsed and displayed** — same parser pipeline (tag-protocol, json-structured, markdown-blocks, passthrough, fallback)
5. **State commands still apply** — real AI response commands update state; ConfigPanel reflects changes
6. **Session persists across page reload** — save to IndexedDB on each turn; reload → session list → load → continue
7. **Sessions can be listed and loaded** — dropdown of saved sessions with timestamps
8. **All tests pass** — 36 existing + new Phase 2 tests
9. **Production build succeeds** — `npm run build` outputs both index.html and framework.html
10. **Legacy app remains untouched** — zero modifications to files on the NEVER MODIFY list

---

## 12. Implementation Plan

### Phase 2A — FrameworkDB (first, no AI dependency)

1. Create `framework/transport/framework-db.ts` — `createFrameworkDB()` implementing `FrameworkDB` over IndexedDB
2. Create `framework/__tests__/helpers/fake-indexeddb.ts` — minimal shim for Node test environment
3. Write unit tests for save/load/delete/list
4. Wire into `framework-app.tsx` (replace `createFakeDB()`)
5. Verify: session saves between turns (check IndexedDB in DevTools)
6. Verify: existing 36 tests still pass (fake DB still used in tests)

### Phase 2B — RealAIClient

1. Create `framework/transport/ai-client.ts` — `createRealAIClient(settings)` implementing `AICompletionClient`
2. Support two modes: `"mock"` (return preset string, like current) and `"openai-compatible"` (real fetch)
3. Create `framework/__tests__/helpers/mock-fetch.ts` — vitest mock for global fetch
4. Write unit tests for request building, response parsing, error handling
5. Verify: existing 36 tests still pass (mock AI still used in tests)

### Phase 2C — Runtime Settings

1. Create `framework/transport/runtime-settings.ts` — `RuntimeSettings` type + `loadSettings(db)` + `saveSettings(db, settings)`
2. Add default settings (mock mode, empty apiKey)
3. Write unit tests for settings load/save round-trip
4. Add `settings:default` key to FrameworkDB

### Phase 2D — UI Wiring

1. Update `layout-shell.tsx` — add Mock/Real toggle, minimal AI config form, New/Load session buttons, save indicator
2. Update `framework-app.tsx` — manage settings state, session list, wire real deps conditionally
3. Add `listSessions()` helper to `session-lifecycle.ts` (or inline in framework-app.tsx)
4. Manual smoke test: mock mode → real mode → send message → verify response → reload → load session → verify state

### Phase 2E — Tests & Build Verification

1. Write Phase 2 unit and integration tests
2. Run full test suite: `npm test`
3. Type-check: `npx tsc --noEmit -p tsconfig.test.json`
4. Build: `npm run build`
5. Verify dist output contains both entry points
6. Verify legacy app loads unchanged (`/index.html`)
7. Git diff audit: confirm zero legacy modifications
8. Mark Phase 2 complete; update CLAUDE.md Phase Status

---

**End of Phase 2 Design Document**
