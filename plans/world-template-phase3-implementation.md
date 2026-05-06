# World Template Phase 3 Implementation Summary

## Scope

Phase 3 focused on separating generic narrative prompts from wuxia-specific rules at runtime.

## Completed

- Added `worldTemplates/wuxia/prompts.ts` as the wuxia prompt package declaration.
- Added `promptIds` to `WorldTemplateDefinition`.
- Registered wuxia prompt ids and prompt groups on `wuxiaWorldTemplate`.
- Updated `hooks/useGame/promptRuntime.ts` so `buildRuntimePromptPool` receives `templateId`.
- When the active template is not `wuxia`, runtime prompt composition filters out wuxia prompt ids such as:
  - `core_realm`
  - `core_cot_combat`
  - `stat_combat`
  - `stat_cultivation`
  - `stat_kungfu`
  - wuxia difficulty and physiology prompt variants
- Updated `hooks/useGame/systemPromptBuilder.ts` so non-wuxia templates:
  - disable cultivation-aware prompt filtering for the generated context
  - skip realm template prompt injection
  - skip fandom realm block replacement
  - skip battle context injection
  - skip sect context injection
  - build difficulty prompt summaries from the template-filtered prompt pool
- Updated `hooks/useGame.ts` so the prompt builder always receives `templateId` and `templateState`, and context snapshot caching invalidates when either changes.

## Verification

- `npm.cmd run build` passed after implementation.
- Existing Vite warnings remain unchanged in nature:
  - unresolved runtime image references
  - circular chunk warning
  - large chunk warning

## Phase 4 Starting Point

Phase 4 should move wuxia UI panels into the template area without changing behavior:

- Move equipment panel files into `worldTemplates/wuxia/panels`.
- Move battle panel files into `worldTemplates/wuxia/panels`.
- Move team panel files into `worldTemplates/wuxia/panels`.
- Move kungfu panel files into `worldTemplates/wuxia/panels`.
- Move sect panel files into `worldTemplates/wuxia/panels`.
- Update imports in `App.tsx`, `RightPanel`, `MobileQuickMenu`, and modal lazy-load points.
- Keep panel ids stable so Phase 1 panel filtering continues to work.
- Run `npm.cmd run build` after each small move or after each panel group.
