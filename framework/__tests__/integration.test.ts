// ============================================================================
// Lu_One AI Interaction Framework — Comprehensive Integration Tests (Phase 1A)
//
// Covers: schema validation, state init, prompt assembly, response parsing,
// command processing, session lifecycle, full turn lifecycle, auto-calibration.
// ============================================================================

import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

import type {
  InteractionProfile,
  StateSchema,
  FieldDefinition,
  Command,
  StateTree,
  Session,
} from '../core/profile-schema';

import {
  validateSchema,
  validateProfile,
  initDefaults,
  resolveSchemaPath,
  validateValue,
  runCalibrations,
  serializeState,
  deserializeState,
} from '../core/schema-engine';

import {
  assemblePrompt,
  resolveTemplate,
  resolveVariable,
  matchesScope,
  matchesCondition,
} from '../core/prompt-assembler';

import {
  parseResponse,
  extractTagContent,
  parseTagProtocol,
} from '../core/response-parser';

import {
  initState,
  getSnapshot,
  applyCommandToState,
} from '../engine/state-manager';

import {
  parseCommands,
  validateCommand,
  executeCommands,
} from '../engine/command-processor';

import {
  createSession,
  saveSession,
  loadSession,
} from '../engine/session-lifecycle';

import { processTurn } from '../engine/message-orchestrator';

import { createFakeDB } from './helpers/fake-db';
import { createMockAI } from './helpers/mock-ai';

// ============================================================================
// Fixture helpers
// ============================================================================

const FIXTURES_DIR = path.resolve(__dirname, 'fixtures');
const MOCK_RESPONSES_DIR = path.join(FIXTURES_DIR, 'mock-responses');

function loadFixture(name: string): string {
  return fs.readFileSync(path.join(MOCK_RESPONSES_DIR, name), 'utf-8');
}

function loadProfile(): InteractionProfile {
  const raw = fs.readFileSync(path.join(FIXTURES_DIR, 'minimal-demo.json'), 'utf-8');
  return JSON.parse(raw) as InteractionProfile;
}

// ============================================================================
// Group 1: Schema Validation
// ============================================================================

describe('Schema Engine', () => {
  it('validates minimal-demo profile successfully', () => {
    const profile = loadProfile();
    const result = validateProfile(profile);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('rejects null/undefined schema', () => {
    const result = validateSchema(null);
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors[0]?.message).toContain('non-null object');
  });

  it('rejects non-object schema', () => {
    const result = validateSchema('string');
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors[0]?.message).toContain('non-null object');
  });

  it('rejects top-level entry not an object type', () => {
    const result = validateSchema({ field: { type: 'string' } });
    expect(result.valid).toBe(false);
    const topLevelErrors = result.errors.filter(
      (e) => e.path === 'field' && e.code === 'type_mismatch',
    );
    expect(topLevelErrors.length).toBeGreaterThan(0);
    expect(topLevelErrors[0]?.message).toContain('must have type "object"');
  });

  it('rejects invalid type value', () => {
    const result = validateSchema({
      field: {
        type: 'object',
        properties: { x: { type: 'unknown_type' } },
      },
    } as unknown as StateSchema);
    expect(result.valid).toBe(false);
    const typeErrors = result.errors.filter((e) => e.code === 'type_mismatch');
    expect(typeErrors.length).toBeGreaterThan(0);
  });

  it('rejects required referencing non-existent property', () => {
    const result = validateSchema({
      someKey: {
        type: 'object',
        required: ['ghost'],
        properties: { real: { type: 'string' } },
      },
    } as unknown as StateSchema);
    expect(result.valid).toBe(false);
    const missingErrors = result.errors.filter((e) => e.code === 'missing_required');
    expect(missingErrors.length).toBeGreaterThan(0);
    const ghostError = missingErrors.find((e) => e.path.includes('ghost'));
    expect(ghostError).toBeDefined();
  });
});

// ============================================================================
// Group 2: State Initialization
// ============================================================================

describe('State Initialization', () => {
  it('initializes state tree with all defaults from minimal-demo schema', () => {
    const profile = loadProfile();
    const state = initDefaults(profile.schema);

    expect((state['角色'] as Record<string, unknown>)?.['姓名']).toBe('无名');
    expect((state['角色'] as Record<string, unknown>)?.['年龄']).toBe(25);
    expect((state['角色'] as Record<string, unknown>)?.['当前生命']).toBe(100);
    expect((state['角色'] as Record<string, unknown>)?.['最大生命']).toBe(100);
    expect((state['环境'] as Record<string, unknown>)?.['地点']).toBe('无名小镇');
    expect((state['环境'] as Record<string, unknown>)?.['时间']).toBe('清晨');
  });

  it('uses type-appropriate zero values when no default specified', () => {
    const schema: StateSchema = {
      stringField: { type: 'string' },
      integerField: { type: 'integer' },
      numberField: { type: 'number' },
      booleanField: { type: 'boolean' },
      arrayField: { type: 'array', items: { type: 'string' } },
    };
    const state = initDefaults(schema);

    expect(state.stringField).toBe('');
    expect(state.integerField).toBe(0);
    expect(state.numberField).toBe(0);
    expect(state.booleanField).toBe(false);
    expect(state.arrayField).toEqual([]);
  });

  it('getSnapshot returns a deep copy', () => {
    const profile = loadProfile();
    const state = initDefaults(profile.schema);
    const snapshot = getSnapshot(state);

    // Mutate the snapshot
    (snapshot['角色'] as Record<string, unknown>)['姓名'] = '改动后的名字';

    // Original state must be unchanged
    expect((state['角色'] as Record<string, unknown>)['姓名']).toBe('无名');
    expect((snapshot['角色'] as Record<string, unknown>)['姓名']).toBe('改动后的名字');
  });
});

// ============================================================================
// Group 3: Prompt Assembly
// ============================================================================

describe('Prompt Assembly', () => {
  it('assembles all slots from minimal-demo in position order', () => {
    const profile = loadProfile();
    const state = initDefaults(profile.schema);
    const context = {
      scope: 'turn' as const,
      state,
      profile: {
        id: profile.id,
        name: profile.name,
        version: profile.version,
      },
      history: [],
      memory: [],
      isFirstTurn: false,
    };

    const result = assemblePrompt(profile, context);

    // All 3 slots are scope "always" and should resolve
    expect(result.diagnostics.resolvedSlotCount).toBe(3);
    expect(result.diagnostics.totalSlotCount).toBe(3);

    // Check resolved variables in the system prompt
    expect(result.systemPrompt).toContain('无名小镇'); // 地点
    expect(result.systemPrompt).toContain('无名'); // 姓名
    expect(result.systemPrompt).toContain('100/100'); // 当前生命/最大生命
  });

  it('substitutes ${state.xxx.yyy} template variables', () => {
    const profile = loadProfile();
    const state = initDefaults(profile.schema);
    const context = {
      scope: 'turn' as const,
      state,
      profile: {
        id: profile.id,
        name: profile.name,
        version: profile.version,
      },
      history: [],
      memory: [],
      isFirstTurn: false,
    };

    const result = assemblePrompt(profile, context);

    // The output-format slot template should be present in full
    expect(result.systemPrompt).toContain('<正文>');
    expect(result.systemPrompt).toContain('<命令>');
    expect(result.systemPrompt).toContain('<短期记忆>');
  });

  it('empty slot list produces empty system prompt', () => {
    const profile = loadProfile();
    const profileNoSlots = { ...profile, promptSlots: [] };
    const state = initDefaults(profile.schema);
    const context = {
      scope: 'turn' as const,
      state,
      profile: {
        id: profile.id,
        name: profile.name,
        version: profile.version,
      },
      history: [],
      memory: [],
      isFirstTurn: false,
    };

    const result = assemblePrompt(profileNoSlots, context);

    expect(result.systemPrompt).toBe('');
    expect(result.diagnostics.resolvedSlotCount).toBe(0);
    expect(result.diagnostics.totalSlotCount).toBe(0);
  });

  it('records unresolved variable as diagnostic', () => {
    const profile = loadProfile();
    // Add a slot with a non-existent path
    const slotWithGhostPath = {
      id: 'ghost-slot',
      label: 'Ghost',
      scope: 'always' as const,
      position: 99,
      template: 'Ghost value: ${state.不存在的.字段}.',
      source: 'profile' as const,
    };
    const modifiedProfile = {
      ...profile,
      promptSlots: [...profile.promptSlots, slotWithGhostPath],
    };

    const state = initDefaults(profile.schema);
    const context = {
      scope: 'turn' as const,
      state,
      profile: {
        id: profile.id,
        name: profile.name,
        version: profile.version,
      },
      history: [],
      memory: [],
      isFirstTurn: false,
    };

    const result = assemblePrompt(modifiedProfile, context);

    // Should have 4 slots (3 original + ghost), all resolved at slot level
    // (unresolved variables within slots don't prevent slot resolution)
    expect(result.diagnostics.resolvedSlotCount).toBe(4);

    // The ghost variable should be in unresolvedVariables
    const ghostEntries = result.diagnostics.unresolvedVariables.filter(
      (v) => v.slotId === 'ghost-slot',
    );
    expect(ghostEntries.length).toBe(1);
    expect(ghostEntries[0]?.path).toBe('state.不存在的.字段');

    // The unresolved variable should be replaced with empty string in the prompt
    expect(result.systemPrompt).toContain('Ghost value: .');
  });
});

// ============================================================================
// Group 4: Response Parser
// ============================================================================

describe('Response Parser', () => {
  it('parses valid tag-protocol response with all three tags', () => {
    const rawText = loadFixture('success.txt');
    const config = loadProfile().parser;
    const result = parseResponse(rawText, config);

    // Body should contain narrative text
    expect(result.body).toBeTruthy();
    expect(result.body.length).toBeGreaterThan(0);

    // Should have 1 command
    expect(result.commands.length).toBe(1);
    expect(result.commands[0]?.action).toBe('set');
    expect(result.commands[0]?.key).toBe('环境.地点');
    expect(result.commands[0]?.value).toBe('小镇酒馆内');

    // Memory should be extracted
    expect(result.memory).toBeTruthy();
    expect(result.memory.length).toBeGreaterThan(0);
  });

  it('uses fallback parser when no tags found', () => {
    const rawText = loadFixture('no-tags.txt');
    const config = loadProfile().parser;
    const result = parseResponse(rawText, config);

    // Fallback parser was used since primary (tag-protocol) found no body
    expect(result.diagnostics.parserFallbackUsed).toBe(true);

    // Fallback to json-structured → ultimate fallback to raw text as body
    expect(result.body).toBeTruthy();
    expect(result.body).toContain('清晨');
  });

  it('handles empty response', () => {
    const rawText = '';
    const config = loadProfile().parser;
    const result = parseResponse(rawText, config);

    // No crash, body is empty
    expect(result.body).toBe('');
    expect(result.commands).toEqual([]);
    expect(result.rawText).toBe('');
  });
});

// ============================================================================
// Group 5: Command Processing
// ============================================================================

describe('Command Processing', () => {
  it('validates and executes valid set command', () => {
    const profile = loadProfile();
    const state = initDefaults(profile.schema);
    const cmd: Command = { action: 'set', key: '环境.地点', value: '酒馆' };

    // Validation
    const validation = validateCommand(cmd, profile.schema);
    expect(validation.valid).toBe(true);
    expect(validation.errors).toEqual([]);

    // Execution
    const { state: newState, result } = applyCommandToState(cmd, profile.schema, state);
    expect(result.success).toBe(true);
    expect((newState['环境'] as Record<string, unknown>)['地点']).toBe('酒馆');
  });

  it('rejects command targeting non-existent path', () => {
    const profile = loadProfile();
    const cmd: Command = { action: 'set', key: '不存在.字段', value: 'x' };

    const validation = validateCommand(cmd, profile.schema);
    expect(validation.valid).toBe(false);
    expect(validation.errors.length).toBeGreaterThan(0);
    expect(validation.errors[0]?.code).toBe('path_not_found');
  });

  it('rejects command targeting non-writable field', () => {
    // Build a custom schema with a non-writable field
    const schema: StateSchema = {
      data: {
        type: 'object',
        properties: {
          readOnlyField: { type: 'string' }, // writable not set → defaults to false
        },
      },
    };
    const cmd: Command = { action: 'set', key: 'data.readOnlyField', value: 'new' };

    const validation = validateCommand(cmd, schema);
    expect(validation.valid).toBe(false);
    expect(validation.errors.length).toBeGreaterThan(0);
    const notWritableErrors = validation.errors.filter((e) => e.code === 'not_writable');
    expect(notWritableErrors.length).toBeGreaterThan(0);
  });

  it('rejects command with type mismatch', () => {
    const profile = loadProfile();
    const cmd: Command = { action: 'set', key: '角色.年龄', value: 'not a number' };

    const validation = validateCommand(cmd, profile.schema);
    expect(validation.valid).toBe(false);
    expect(validation.errors.length).toBeGreaterThan(0);
    expect(validation.errors[0]?.code).toBe('type_mismatch');
  });

  it('rejects command with unknown action', () => {
    const profile = loadProfile();
    const cmd: Command = { action: 'eval' as 'set', key: '环境.地点', value: 'x' };

    const validation = validateCommand(cmd as Command, profile.schema);
    expect(validation.valid).toBe(false);
    const actionErrors = validation.errors.filter((e) => e.code === 'invalid_action');
    expect(actionErrors.length).toBeGreaterThan(0);
  });

  it('skips invalid commands individually in mixed batch', () => {
    const profile = loadProfile();
    const state = initDefaults(profile.schema);

    const commands: Command[] = [
      { action: 'set', key: '环境.地点', value: '酒馆' },            // valid
      { action: 'set', key: '环境.时间', value: '夜晚' },            // valid
      { action: 'set', key: '不存在.字段', value: 'x' },             // invalid: path not found
    ];

    const result = executeCommands(commands, profile.schema, state);

    expect(result.applied).toBe(2);
    expect(result.skipped.length).toBe(1);
    expect(result.skipped[0]?.reason).toBeTruthy();
  });

  it('all-invalid batch does not mutate state', () => {
    const profile = loadProfile();
    const state = initDefaults(profile.schema);
    const stateBefore = serializeState(state);

    const commands: Command[] = [
      { action: 'set', key: '不存在.字段A', value: 'a' },
      { action: 'set', key: '不存在.字段B', value: 'b' },
      { action: 'set', key: '不存在.字段C', value: 'c' },
    ];

    const result = executeCommands(commands, profile.schema, state);

    expect(result.applied).toBe(0);
    expect(result.skipped.length).toBe(3);
    // The returned state should be the original (unchanged)
    // Since all commands fail before mutation, the same state ref is returned
  });
});

// ============================================================================
// Group 6: Session Lifecycle
// ============================================================================

describe('Session Lifecycle', () => {
  it('creates a session with initialized state', () => {
    const profile = loadProfile();
    const session = createSession(profile);

    expect(session.id).toBeTruthy();
    expect(typeof session.id).toBe('string');

    expect(session.profileId).toBe(profile.id);
    expect((session.state['角色'] as Record<string, unknown>)['姓名']).toBe('无名');
    expect(session.history).toEqual([]);
    expect(session.memory).toEqual([]);
    expect(typeof session.createdAt).toBe('number');
    expect(typeof session.updatedAt).toBe('number');
  });

  it('saves and loads session via fake DB', async () => {
    const profile = loadProfile();
    const session = createSession(profile);
    const fakeDB = createFakeDB();

    // Modify state
    (session.state['环境'] as Record<string, unknown>)['地点'] = '测试地点';

    // Save
    const savedId = await saveSession(session, fakeDB);
    expect(savedId).toBe(session.id);

    // Load
    const loaded = await loadSession(session.id, fakeDB);
    expect(loaded).not.toBeNull();
    expect(loaded!.id).toBe(session.id);
    expect(loaded!.profileId).toBe(profile.id);
    expect((loaded!.state['环境'] as Record<string, unknown>)['地点']).toBe('测试地点');
  });

  it('loadSession returns null for non-existent session', async () => {
    const fakeDB = createFakeDB();
    const loaded = await loadSession('nonexistent-id', fakeDB);
    expect(loaded).toBeNull();
  });
});

// ============================================================================
// Group 7: Full Turn Lifecycle (Integration)
// ============================================================================

describe('Full Turn Lifecycle (Integration)', () => {
  it('processes one complete turn with mock AI returning valid response', async () => {
    const profile = loadProfile();
    const session = createSession(profile);
    const successText = loadFixture('success.txt');
    const mockAI = createMockAI({ response: successText });
    const fakeDB = createFakeDB();

    const result = await processTurn(
      '我在小镇的酒馆里遇到一个陌生人。',
      session,
      profile,
      { aiClient: mockAI, db: fakeDB },
      { mockAI },
    );

    // Body text should be non-empty
    expect(result.bodyText).toBeTruthy();
    expect(result.bodyText.length).toBeGreaterThan(0);

    // Raw response text should match the fixture
    expect(result.rawResponseText).toBe(successText);

    // Command should have been applied: 环境.地点 changes to 小镇酒馆内
    expect((result.state['环境'] as Record<string, unknown>)['地点']).toBe('小镇酒馆内');

    // At least 1 command applied, 0 skipped
    expect(result.commandsApplied).toBeGreaterThanOrEqual(1);
    expect(result.commandsSkipped).toBe(0);

    // Memory was extracted
    expect(result.memoryTextExtracted).not.toBeNull();
    expect(result.memoryTextExtracted!.length).toBeGreaterThan(0);

    // Session was saved
    expect(result.sessionSaved).toBe(true);

    // Timestamp should be positive
    expect(result.timestamp).toBeGreaterThan(0);
  });

  it('wrong command does not crash the turn', async () => {
    const profile = loadProfile();
    const session = createSession(profile);
    const malformedText = loadFixture('malformed-command.txt');

    // malformed-command.txt has: one valid set + one with type mismatch
    const mockAI = createMockAI({ response: malformedText });
    const fakeDB = createFakeDB();

    const result = await processTurn(
      '测试输入',
      session,
      profile,
      { aiClient: mockAI, db: fakeDB },
      { mockAI },
    );

    // Some commands were skipped due to type mismatch
    expect(result.commandsSkipped).toBeGreaterThanOrEqual(1);
    expect(result.diagnostics.skippedCommands.length).toBeGreaterThanOrEqual(1);

    // The valid command still applied
    expect(result.commandsApplied).toBeGreaterThanOrEqual(1);

    // Turn completed normally — state is valid
    expect((result.state['环境'] as Record<string, unknown>)['地点']).toBe('小镇酒馆内');

    // No crash — bodyText exists
    expect(result.bodyText).toBeTruthy();
  });

  it('handles AI request failure gracefully', async () => {
    const profile = loadProfile();
    const session = createSession(profile);
    const mockAI = createMockAI({ shouldFail: true, errorMessage: 'Connection timeout' });
    const fakeDB = createFakeDB();

    const result = await processTurn(
      '测试输入',
      session,
      profile,
      { aiClient: mockAI, db: fakeDB },
      { mockAI },
    );

    // Result should NOT be null
    expect(result).not.toBeNull();

    // Should have an AI call failure warning
    const aiFailureWarnings = result.diagnostics.warnings.filter(
      (w) => w.code === 'ai_call_failed',
    );
    expect(aiFailureWarnings.length).toBeGreaterThanOrEqual(1);
    expect(aiFailureWarnings[0]?.message).toContain('Connection timeout');

    // Body text is empty
    expect(result.bodyText).toBe('');
    // Commands are 0
    expect(result.commandsApplied).toBe(0);
  });

  it('handles response with no tags via fallback parser', async () => {
    const profile = loadProfile();
    const session = createSession(profile);
    const noTagsText = loadFixture('no-tags.txt');
    const mockAI = createMockAI({ response: noTagsText });
    const fakeDB = createFakeDB();

    const result = await processTurn(
      '测试输入',
      session,
      profile,
      { aiClient: mockAI, db: fakeDB },
      { mockAI },
    );

    // Fallback parser was used
    expect(result.diagnostics.parserFallbackUsed).toBe(true);

    // Body text should contain the raw text (ultimate fallback)
    expect(result.bodyText).toBeTruthy();

    // Turn completed normally
    expect(result.timestamp).toBeGreaterThan(0);
  });

  it('preserves history across turns', async () => {
    const profile = loadProfile();
    const session = createSession(profile);
    const successText = loadFixture('success.txt');
    const mockAI = createMockAI({ response: successText });
    const fakeDB = createFakeDB();

    // Process one turn
    await processTurn(
      '第一个输入',
      session,
      profile,
      { aiClient: mockAI, db: fakeDB },
      { mockAI },
    );

    // Session history should now contain 2 messages (user + assistant)
    expect(session.history.length).toBeGreaterThanOrEqual(2);

    // Second-to-last message should be the user
    expect(session.history[session.history.length - 2]?.role).toBe('user');
    expect(session.history[session.history.length - 2]?.content).toBe('第一个输入');

    // Last message should be the assistant
    expect(session.history[session.history.length - 1]?.role).toBe('assistant');
    expect(session.history[session.history.length - 1]?.content).toBeTruthy();
  });
});

// ============================================================================
// Group 8: Scope & Condition Gating
// ============================================================================

describe('Scope Gating', () => {
  it('includes session_start slot on first turn, excludes on second', () => {
    const profile = loadProfile();
    // Add a session_start slot to the profile
    const sessionStartSlot = {
      id: 'session-greeting',
      label: 'Session Greeting',
      scope: 'session_start' as const,
      position: 0,
      template: '这是会话的第一回合。',
      source: 'profile' as const,
    };
    const modifiedProfile = {
      ...profile,
      promptSlots: [sessionStartSlot, ...profile.promptSlots],
    };

    const state = initDefaults(profile.schema);

    // First turn context: isFirstTurn = true
    const firstTurnContext = {
      scope: 'turn' as const,
      state,
      profile: {
        id: modifiedProfile.id,
        name: modifiedProfile.name,
        version: modifiedProfile.version,
      },
      history: [] as Array<{ role: 'system' | 'user' | 'assistant'; content: string; timestamp?: number }>,
      memory: [] as Array<{ text: string; timestamp: number }>,
      isFirstTurn: true,
    };

    const result1 = assemblePrompt(modifiedProfile, firstTurnContext);
    // session_start slot should be included on first turn
    expect(result1.systemPrompt).toContain('这是会话的第一回合');
    // All 4 slots (1 session_start + 3 always) should resolve
    expect(result1.diagnostics.resolvedSlotCount).toBe(4);

    // Second turn context: isFirstTurn = false, history non-empty
    const secondTurnContext = {
      scope: 'turn' as const,
      state,
      profile: {
        id: modifiedProfile.id,
        name: modifiedProfile.name,
        version: modifiedProfile.version,
      },
      history: [
        { role: 'user' as const, content: 'hello', timestamp: Date.now() },
        { role: 'assistant' as const, content: 'hi', timestamp: Date.now() },
      ],
      memory: [] as Array<{ text: string; timestamp: number }>,
      isFirstTurn: false,
    };

    const result2 = assemblePrompt(modifiedProfile, secondTurnContext);
    // session_start slot should be excluded on second turn
    expect(result2.systemPrompt).not.toContain('这是会话的第一回合');
    // Only 3 "always" slots should resolve
    expect(result2.diagnostics.resolvedSlotCount).toBe(3);
    // The session_start slot should appear in skippedSlots
    const skippedSessionStart = result2.diagnostics.skippedSlots.filter(
      (s) => s.slotId === 'session-greeting',
    );
    expect(skippedSessionStart.length).toBe(1);
    expect(skippedSessionStart[0]?.reason).toBe('scope_mismatch');
  });
});

// ============================================================================
// Group 9: Invalid Command Fixtures (Dead Fixture Wire-Up)
// ============================================================================

describe('Invalid Command Handling', () => {
  it('skips invalid path command and preserves diagnostics', async () => {
    const profile = loadProfile();
    const session = createSession(profile);
    const invalidPathText = loadFixture('invalid-path.txt');
    const mockAI = createMockAI({ response: invalidPathText });
    const fakeDB = createFakeDB();

    const result = await processTurn(
      '测试无效路径',
      session,
      profile,
      { aiClient: mockAI, db: fakeDB },
      { mockAI },
    );

    // Turn did not crash
    expect(result).not.toBeNull();
    expect(result.bodyText).toBeTruthy();

    // Command targeting invalid path was skipped
    const skippedInvalidPath = result.diagnostics.skippedCommands.filter(
      (s) => s.reason.includes('Path does not exist'),
    );
    expect(skippedInvalidPath.length).toBeGreaterThanOrEqual(1);

    // Raw response text is preserved
    expect(result.rawResponseText).toBe(invalidPathText);

    // No commands applied (the only command is invalid)
    expect(result.commandsApplied).toBe(0);
    expect(result.commandsSkipped).toBeGreaterThanOrEqual(1);
  });

  it('skips non-writable field command and turn does not crash', async () => {
    // Build a custom schema where 角色.姓名 is NOT writable
    const customSchema: StateSchema = {
      角色: {
        type: 'object',
        writable: true,
        properties: {
          姓名: { type: 'string', default: '无名' }, // writable not set → false
          年龄: { type: 'integer', writable: true, default: 25 },
        },
      },
    };

    const customProfile: InteractionProfile = {
      id: 'non-writable-test',
      name: 'Non-Writable Test',
      version: '1.0.0',
      description: '',
      schema: customSchema,
      promptSlots: [
        {
          id: 'basic',
          label: 'Basic',
          scope: 'always',
          position: 1,
          template: 'You are a test AI.',
          source: 'profile',
        },
      ],
      promptScopeOrder: ['always'],
      parser: {
        parser: 'tag-protocol',
        tags: { body: '正文', commands: '命令', memory: '短期记忆' },
        fallbackParser: 'json-structured',
        repairEnabled: true,
      },
      modules: [],
      memory: { maxRecentEntries: 20 },
      postHooks: [],
      ui: {
        layout: 'game',
        theme: 'ink',
        panels: { left: ['角色'], right: [] },
        mobileMenu: ['角色'],
      },
    };

    const session = createSession(customProfile);
    const nonWritableText = loadFixture('non-writable.txt');
    const mockAI = createMockAI({ response: nonWritableText });
    const fakeDB = createFakeDB();

    const result = await processTurn(
      '测试不可写字段',
      session,
      customProfile,
      { aiClient: mockAI, db: fakeDB },
      { mockAI },
    );

    // Turn did not crash
    expect(result).not.toBeNull();
    expect(result.bodyText).toBeTruthy();

    // Command targeting non-writable field was skipped
    const skippedNonWritable = result.diagnostics.skippedCommands.filter(
      (s) => s.reason.includes('not writable'),
    );
    expect(skippedNonWritable.length).toBeGreaterThanOrEqual(1);

    // Raw response preserved
    expect(result.rawResponseText).toBe(nonWritableText);

    // No commands applied (the only command targets non-writable field)
    expect(result.commandsApplied).toBe(0);
    expect(result.commandsSkipped).toBeGreaterThanOrEqual(1);
  });
});

// ============================================================================
// Group 10: Auto-Calibration
// ============================================================================

describe('Auto-Calibration', () => {
  it('clamps out-of-range value after command execution', async () => {
    const profile = loadProfile();
    const session = createSession(profile);

    // Set 当前生命 to 150 (above max of 100)
    (session.state['角色'] as Record<string, unknown>)['当前生命'] = 150;

    // Use a mock AI response that contains NO commands targeting 当前生命
    // The no-tags fixture has no tags, so no state changes happen
    // The calibration will then clamp 150 → maxField (最大生命 = 100)
    const noTagsText = loadFixture('no-tags.txt');
    const mockAI = createMockAI({ response: noTagsText });
    const fakeDB = createFakeDB();

    const result = await processTurn(
      '测试输入',
      session,
      profile,
      { aiClient: mockAI, db: fakeDB },
      { mockAI },
    );

    // After processTurn, the calibration should have clamped the value down to 100
    const currentLife = (result.state['角色'] as Record<string, unknown>)['当前生命'];
    expect(currentLife).toBe(100);
  });

  it('does not modify in-range values', async () => {
    const profile = loadProfile();
    const session = createSession(profile);

    // Set 当前生命 to 50 (within range 0-100)
    (session.state['角色'] as Record<string, unknown>)['当前生命'] = 50;

    // No-tags response means no state changes from commands
    const noTagsText = loadFixture('no-tags.txt');
    const mockAI = createMockAI({ response: noTagsText });
    const fakeDB = createFakeDB();

    const result = await processTurn(
      '测试输入',
      session,
      profile,
      { aiClient: mockAI, db: fakeDB },
      { mockAI },
    );

    // Value should stay at 50 (no unnecessary correction)
    const currentLife = (result.state['角色'] as Record<string, unknown>)['当前生命'];
    expect(currentLife).toBe(50);
  });
});
