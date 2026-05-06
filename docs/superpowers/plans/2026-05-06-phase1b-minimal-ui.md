# Phase 1B Minimal UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a separate React entry point that runs the Phase 1A framework runtime in a minimal ChatList + auto-panel UI shell, with zero impact on legacy App.tsx.

**Architecture:** A new HTML page (`framework.html`) loads `framework-main.tsx` which renders `<FrameworkApp>`. FrameworkApp loads the demo profile, creates a session with fake deps, and exposes `processTurn()` to the UI. LayoutShell splits into ChatList (left) and config-driven panels (right). All state flows through `TurnResult` — no global store, no context provider for Phase 1B.

**Tech Stack:** React 19, Tailwind CSS 3.4, TypeScript 5.8, Vite 6

---

### Task 1: Create framework.html entry point

**Files:**
- Create: `framework.html`

- [ ] **Step 1: Create framework.html**

```html
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Lu_One Framework — Phase 1B</title>
    <link rel="stylesheet" href="./styles/tailwind.css" />
  </head>
  <body class="bg-gray-950 text-gray-100 font-sans overflow-hidden h-screen w-screen">
    <div id="framework-root" class="h-full"></div>
    <script type="module" src="/framework-main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 2: Verify HTML is served**

Run: `npm run dev`
Open: `http://localhost:3000/framework.html`
Expected: blank page (no errors in console), React hasn't mounted yet.

---

### Task 2: Create framework-main.tsx entry point

**Files:**
- Create: `framework-main.tsx`

- [ ] **Step 1: Create the entry module**

```typescript
import React from 'react';
import ReactDOM from 'react-dom/client';
import { FrameworkApp } from './framework/ui/framework-app';

const rootElement = document.getElementById('framework-root');
if (!rootElement) {
  throw new Error('Could not find #framework-root element');
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <FrameworkApp />
  </React.StrictMode>
);
```

- [ ] **Step 2: Verify it fails with missing module error**

Open `http://localhost:3000/framework.html`
Expected: error about missing `./framework/ui/framework-app` module (doesn't exist yet).

---

### Task 3: Create FrameworkApp top-level component

**Files:**
- Create: `framework/ui/framework-app.tsx`

- [ ] **Step 1: Create FrameworkApp**

```typescript
import React, { useState, useCallback, useRef } from 'react';
import type { InteractionProfile, Session, TurnResult, OrchestratorDeps } from '../core/profile-schema';
import { createSession } from '../engine/session-lifecycle';
import { processTurn } from '../engine/message-orchestrator';
import { createFakeDB } from '../__tests__/helpers/fake-db';
import { createMockAI } from '../__tests__/helpers/mock-ai';
import { LayoutShell } from './layout-shell';
import profileData from '../__tests__/fixtures/minimal-demo.json';

export function FrameworkApp() {
  const profile = profileData as InteractionProfile;
  const [session, setSession] = useState<Session>(() => createSession(profile));
  const [bodyText, setBodyText] = useState<string>('');
  const [state, setState] = useState(session.state);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dbRef = useRef(createFakeDB());
  const mockAIRef = useRef(createMockAI({
    response: `<正文>
你推开吱呀作响的木门，走进了这间坐落在无名小镇边缘的酒馆。昏黄的油灯在木梁上摇曳，把人的影子拉得忽长忽短。

角落里，一个披着深色斗篷的人缓缓抬起头。他的脸被兜帽遮住大半，只有一双锐利的眼睛在阴影中闪动。

"请坐，"他指了指对面的空位，声音带着一丝沙哑，"这么晚了，还能在这里遇见，想必也不是偶然吧。"
</正文>
<命令>
{"action": "set", "key": "环境.地点", "value": "小镇酒馆角落"}
</命令>
<短期记忆>
主角在深夜走进酒馆，遇到了一个神秘斗篷人，对方似乎别有用心。
</短期记忆>`,
  }));

  const deps: OrchestratorDeps = {
    aiClient: mockAIRef.current,
    db: dbRef.current,
  };

  const handleSend = useCallback(async (userInput: string) => {
    setLoading(true);
    setError(null);
    try {
      const result: TurnResult = await processTurn(
        userInput,
        session,
        profile,
        deps,
        { mockAI: mockAIRef.current },
      );
      setBodyText(result.bodyText);
      setState(result.state);
      setSession({ ...session, ...result.state });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [session, profile, deps]);

  return (
    <LayoutShell
      bodyText={bodyText}
      state={state}
      loading={loading}
      error={error}
      profile={profile}
      onSend={handleSend}
    />
  );
}
```

- [ ] **Step 2: Verify it renders**

Open `http://localhost:3000/framework.html`
Expected: page renders LayoutShell (placeholder or error about missing module).

---

### Task 4: Create LayoutShell component

**Files:**
- Create: `framework/ui/layout-shell.tsx`

- [ ] **Step 1: Create LayoutShell**

```typescript
import React, { useState } from 'react';
import type { InteractionProfile, StateTree } from '../core/profile-schema';
import { ConfigPanelRenderer } from './config-panel-renderer';

interface LayoutShellProps {
  bodyText: string;
  state: StateTree;
  loading: boolean;
  error: string | null;
  profile: InteractionProfile;
  onSend: (input: string) => void;
}

export function LayoutShell({ bodyText, state, loading, error, profile, onSend }: LayoutShellProps) {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;
    setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
    setInput('');
    onSend(trimmed);
  };

  // When bodyText updates, append as assistant message
  React.useEffect(() => {
    if (bodyText) {
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === 'assistant' && last.content === bodyText) return prev;
        return [...prev, { role: 'assistant', content: bodyText }];
      });
    }
  }, [bodyText]);

  return (
    <div className="flex h-full">
      {/* Left: Chat */}
      <div className="flex-1 flex flex-col min-w-0 border-r border-gray-800">
        {/* Message list */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 && (
            <p className="text-gray-500 text-center mt-8">输入消息开始交互...</p>
          )}
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-lg px-4 py-2 ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-800 text-gray-100'
                }`}
              >
                <p className="whitespace-pre-wrap text-sm">{msg.content}</p>
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-gray-800 rounded-lg px-4 py-2 text-gray-400 text-sm">
                思考中...
              </div>
            </div>
          )}
          {error && (
            <div className="flex justify-center">
              <div className="bg-red-900/50 text-red-300 rounded-lg px-4 py-2 text-sm">
                {error}
              </div>
            </div>
          )}
        </div>

        {/* Input area */}
        <form onSubmit={handleSubmit} className="border-t border-gray-800 p-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="输入你的行动..."
              disabled={loading}
              className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:border-gray-600 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-6 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              发送
            </button>
          </div>
        </form>
      </div>

      {/* Right: Config Panels */}
      <div className="w-80 flex-shrink-0 overflow-y-auto p-4 space-y-4 hidden md:block">
        <ConfigPanelRenderer profile={profile} state={state} />
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify layout renders with chat and panels**

Open `http://localhost:3000/framework.html`
Expected: two-column layout, empty chat on left, config panels on right.

---

### Task 5: Create ConfigPanelRenderer component

**Files:**
- Create: `framework/ui/config-panel-renderer.tsx`

- [ ] **Step 1: Create ConfigPanelRenderer**

```typescript
import React from 'react';
import type { InteractionProfile, StateTree, StateSchema, FieldDefinition } from '../core/profile-schema';

interface ConfigPanelRendererProps {
  profile: InteractionProfile;
  state: StateTree;
}

function resolveStateValue(state: Record<string, unknown>, path: string): unknown {
  const segments = path.split('.');
  let current: unknown = state;
  for (const seg of segments) {
    if (current === null || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[seg];
  }
  return current;
}

function formatValue(value: unknown, _def: FieldDefinition): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'boolean') return value ? '是' : '否';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function FieldRow({ name, def, value }: { name: string; def: FieldDefinition; value: unknown }) {
  const displayValue = formatValue(value, def);

  return (
    <div className="flex items-center justify-between py-1.5 border-b border-gray-800 last:border-0">
      <span className="text-xs text-gray-400">{def.ui?.label ?? name}</span>
      <span className="text-sm text-gray-200 font-medium tabular-nums">{displayValue}</span>
    </div>
  );
}

function PanelCard({ label, fields, schema, stateObj }: {
  label: string;
  fields: string[];
  schema: StateSchema;
  stateObj: Record<string, unknown>;
}) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
      <div className="px-3 py-2 bg-gray-800/50 border-b border-gray-800">
        <h3 className="text-sm font-semibold text-gray-200">{label}</h3>
      </div>
      <div className="px-3 py-2">
        {fields.map((fieldKey) => {
          const topDef = schema[fieldKey];
          if (!topDef || topDef.type !== 'object' || !topDef.properties) {
            return (
              <FieldRow
                key={fieldKey}
                name={fieldKey}
                def={topDef ?? { type: 'string' }}
                value={stateObj[fieldKey]}
              />
            );
          }
          return (
            <div key={fieldKey} className="mb-3 last:mb-0">
              <h4 className="text-xs font-medium text-gray-500 mb-1 uppercase tracking-wider">
                {topDef.ui?.label ?? fieldKey}
              </h4>
              {Object.entries(topDef.properties).map(([propName, propDef]) => (
                <FieldRow
                  key={propName}
                  name={propName}
                  def={propDef}
                  value={(stateObj[fieldKey] as Record<string, unknown> | undefined)?.[propName]}
                />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ConfigPanelRenderer({ profile, state }: ConfigPanelRendererProps) {
  const leftPanels = profile.ui.panels.left ?? [];
  const rightPanels = profile.ui.panels.right ?? [];

  return (
    <div className="space-y-4">
      {leftPanels.map((panelKey) => {
        const def = profile.schema[panelKey];
        const stateObj = state[panelKey];
        if (!def || !stateObj || typeof stateObj !== 'object' || Array.isArray(stateObj)) return null;
        return (
          <PanelCard
            key={panelKey}
            label={def.ui?.label ?? panelKey}
            fields={[panelKey]}
            schema={profile.schema}
            stateObj={state as Record<string, unknown>}
          />
        );
      })}
      {rightPanels.map((panelKey) => {
        const def = profile.schema[panelKey];
        const stateObj = state[panelKey];
        if (!def || !stateObj || typeof stateObj !== 'object' || Array.isArray(stateObj)) return null;
        return (
          <PanelCard
            key={panelKey}
            label={def.ui?.label ?? panelKey}
            fields={[panelKey]}
            schema={profile.schema}
            stateObj={state as Record<string, unknown>}
          />
        );
      })}
    </div>
  );
}
```

- [ ] **Step 2: Verify config panels render from profile**

Open `http://localhost:3000/framework.html`
Expected: panels "角色" and "环境" render with their fields and values (姓名: 无名, 年龄: 25, etc.).

---

### Task 6: Verification

- [ ] **Step 1: Run existing tests**

```bash
npm test
```
Expected: 33/33 tests pass.

- [ ] **Step 2: Type-check framework**

```bash
npx tsc --noEmit -p tsconfig.test.json
```
Expected: zero errors.

- [ ] **Step 3: Verify legacy files untouched**

```bash
git diff -- hooks/ models/ prompts/ components/ data/ App.tsx index.tsx types.ts services/dbService.ts services/ai/chatCompletionClient.ts index.html
```
Expected: no diff (empty output).

- [ ] **Step 4: Verify build**

```bash
npm run build
```
Expected: build succeeds.

- [ ] **Step 5: Interactive smoke test**

Open `http://localhost:3000/framework.html`
1. Type a message and press send
2. Verify assistant response appears
3. Verify state panel updates (e.g., 环境.地点 changes)
4. Send another message — verify history accumulates
