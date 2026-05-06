// ============================================================================
// Lu_One AI Interaction Framework — Message Orchestrator (Phase 1A)
// Central processTurn() function that ties together all framework modules:
// prompt assembly, AI client call, response parsing, command execution,
// auto-calibration, session persistence, and turn result construction.
// Domain-agnostic. Zero wuxia/game-specific logic.
// ============================================================================

import type {
  Session,
  InteractionProfile,
  TurnResult,
  TurnDiagnostics,
  DiagnosticWarning,
  PromptContext,
  Message,
  AICompletionClient,
  FrameworkDB,
  StateTree,
} from '../core/profile-schema';

import { runCalibrations } from '../core/schema-engine';
import { assemblePrompt } from '../core/prompt-assembler';
import { parseResponse } from '../core/response-parser';
import { executeCommands } from './command-processor';
import { saveSession } from './session-lifecycle';

// ============================================================================
// Types
// ============================================================================

/** Dependencies injected into the orchestrator by the Layer 0 harness. */
export interface OrchestratorDeps {
  /** AI completion client (injected Layer 0). */
  aiClient: AICompletionClient;
  /** Persistence layer (injected Layer 0). */
  db: FrameworkDB;
}

// ============================================================================
// Helpers
// ============================================================================

/**
 * Deep-clone a state tree via JSON round-trip so calibrations never mutate
 * the caller's reference.
 */
function cloneState(state: StateTree): StateTree {
  return JSON.parse(JSON.stringify(state));
}

/**
 * Set a value at a dot-notation path within a state tree.
 * Mutates the provided tree in place and returns it.
 *
 * Intermediate segments that do not exist are created as empty objects.
 * This is deliberately separate from the command pipeline — calibration
 * corrections must apply regardless of writability flags.
 */
function setStateAtPath(state: StateTree, path: string, value: unknown): StateTree {
  const segments = path.split('.');
  let current: Record<string, unknown> = state;

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (seg === undefined) continue;

    if (i === segments.length - 1) {
      current[seg] = value;
    } else {
      let next = current[seg];
      if (next === undefined || next === null || typeof next !== 'object' || Array.isArray(next)) {
        next = {};
        current[seg] = next;
      }
      current = next as Record<string, unknown>;
    }
  }

  return state;
}

/**
 * Build a sanitised TurnDiagnostics from merged pipeline results.
 */
function buildTurnDiagnostics(params: {
  promptWarnings: DiagnosticWarning[];
  parseDiagnostics: TurnDiagnostics;
  execSkipped: Array<{ raw: string; reason: string }>;
  calibrationWarnings: DiagnosticWarning[];
  saveWarning: DiagnosticWarning | null;
}): TurnDiagnostics {
  const warnings: DiagnosticWarning[] = [
    ...params.promptWarnings,
    ...params.parseDiagnostics.warnings,
    ...params.calibrationWarnings,
  ];
  if (params.saveWarning) {
    warnings.push(params.saveWarning);
  }

  const skippedCommands = [
    ...params.parseDiagnostics.skippedCommands,
    ...params.execSkipped.map((s) => ({ raw: s.raw, reason: s.reason })),
  ];

  return {
    warnings,
    skippedCommands,
    parserFallbackUsed: params.parseDiagnostics.parserFallbackUsed,
    repairApplied: params.parseDiagnostics.repairApplied,
  };
}

// ============================================================================
// processTurn
// ============================================================================

/**
 * Process a single user turn through the full AI interaction pipeline.
 *
 * Flow (9 steps):
 *   1. Assemble the system prompt from the profile's prompt slots.
 *   2. Build the message list (system + recent history + user input).
 *   3. Call the AI completion client (with try/catch).
 *   4. Parse the raw AI response through the configured parser.
 *   5. Execute any parsed commands against the live session state.
 *   6. Run auto-calibrations on the resulting state.
 *   7. Update the session (history, memory, state, timestamp).
 *   8. Persist the session via FrameworkDB (with try/catch).
 *   9. Return the TurnResult.
 *
 * The turn ALWAYS produces a TurnResult — errors are captured in
 * `diagnostics`, never thrown from this function.
 *
 * @param userInput  Raw text entered by the user.
 * @param session    Live session object (mutated in-place for history/memory/state).
 * @param profile    Interaction profile driving the pipeline.
 * @param deps       Injected Layer 0 dependencies.
 * @param options    Optional mock AI client and/or AbortSignal.
 */
export async function processTurn(
  userInput: string,
  session: Session,
  profile: InteractionProfile,
  deps: OrchestratorDeps,
  options?: { mockAI?: AICompletionClient; signal?: AbortSignal },
): Promise<TurnResult> {
  // --------------------------------------------------------------------------
  // Step 1 — Prompt Assembly
  // --------------------------------------------------------------------------

  const promptContext: PromptContext = {
    scope: 'turn',
    state: session.state,
    profile: {
      id: profile.id,
      name: profile.name,
      version: profile.version,
      description: profile.description,
    },
    history: session.history,
    memory: session.memory,
    isFirstTurn: session.history.length === 0,
  };

  const assembleResult = assemblePrompt(profile, promptContext);
  const systemPrompt = assembleResult.systemPrompt;

  // Convert prompt assembler diagnostics into DiagnosticWarning[].
  const promptWarnings: DiagnosticWarning[] = [
    ...assembleResult.diagnostics.unresolvedVariables.map((v) => ({
      code: 'unresolved_variable',
      message: `Unresolved variable "${v.variable}" (path: ${v.path}) in slot "${v.slotId}"`,
      detail: v,
    })),
    ...assembleResult.diagnostics.skippedSlots.map((s) => ({
      code: 'skipped_slot',
      message: `Skipped slot "${s.slotId}": ${s.reason}`,
      detail: s,
    })),
  ];

  // --------------------------------------------------------------------------
  // Step 2 — Build Message List
  // --------------------------------------------------------------------------

  const messages: Message[] = [
    { role: 'system', content: systemPrompt },
    ...session.history.slice(-20),
    { role: 'user', content: userInput },
  ];

  // --------------------------------------------------------------------------
  // Step 3 — AI Client Call
  // --------------------------------------------------------------------------

  let rawResponseText: string;

  try {
    const client = options?.mockAI ?? deps.aiClient;
    rawResponseText = await client.completeChat(messages);
  } catch (error: unknown) {
    // Push the user message into history so the conversation is preserved.
    session.history.push({
      role: 'user',
      content: userInput,
      timestamp: Date.now(),
    });

    return {
      bodyText: '',
      rawResponseText: '',
      state: session.state,
      commandsApplied: 0,
      commandsSkipped: 0,
      memoryTextExtracted: null,
      historyLength: session.history.length,
      sessionSaved: false,
      diagnostics: {
        warnings: [
          {
            code: 'ai_call_failed',
            message: `AI completion failed: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        skippedCommands: [],
        parserFallbackUsed: false,
        repairApplied: false,
      },
      timestamp: Date.now(),
    };
  }

  // --------------------------------------------------------------------------
  // Step 4 — Parse Response
  // --------------------------------------------------------------------------

  const parseResult = parseResponse(rawResponseText, profile.parser);

  // --------------------------------------------------------------------------
  // Step 5 — Execute Commands
  // --------------------------------------------------------------------------

  const execResult = executeCommands(
    parseResult.commands,
    profile.schema,
    session.state,
  );

  let workingState = execResult.state;

  // --------------------------------------------------------------------------
  // Step 6 — Run Calibrations
  // --------------------------------------------------------------------------

  const calibrationWarnings: DiagnosticWarning[] = [];
  const hookResults = runCalibrations(workingState, profile.schema);

  if (hookResults.length > 0) {
    // Apply calibrations on a clone to avoid mutating the execution result.
    const calibrated = cloneState(workingState);

    for (const hook of hookResults) {
      for (const correction of hook.corrections) {
        setStateAtPath(calibrated, correction.path, correction.to);
        calibrationWarnings.push({
          code: 'calibration_applied',
          message: `Field "${correction.path}" calibrated: ${correction.reason}`,
          detail: correction,
        });
      }
    }

    workingState = calibrated;
  }

  // --------------------------------------------------------------------------
  // Step 7 — Update Session
  // --------------------------------------------------------------------------

  // Append user message.
  session.history.push({
    role: 'user',
    content: userInput,
    timestamp: Date.now(),
  });

  // Append assistant message.
  session.history.push({
    role: 'assistant',
    content: parseResult.body,
    rawContent: rawResponseText,
    timestamp: Date.now(),
  });

  // Archive memory if any was extracted.
  if (parseResult.memory && parseResult.memory.trim().length > 0) {
    session.memory.push({
      text: parseResult.memory,
      timestamp: Date.now(),
    });
  }

  // Update session state.
  session.state = workingState;
  session.updatedAt = Date.now();

  // --------------------------------------------------------------------------
  // Step 8 — Save Session
  // --------------------------------------------------------------------------

  let sessionSaved = false;
  let saveWarning: DiagnosticWarning | null = null;

  try {
    await saveSession(session, deps.db);
    sessionSaved = true;
  } catch (error: unknown) {
    saveWarning = {
      code: 'session_save_failed',
      message: `Failed to persist session: ${error instanceof Error ? error.message : String(error)}`,
    };
  }

  // --------------------------------------------------------------------------
  // Step 9 — Return TurnResult
  // --------------------------------------------------------------------------

  const diagnostics = buildTurnDiagnostics({
    promptWarnings,
    parseDiagnostics: parseResult.diagnostics,
    execSkipped: execResult.skipped,
    calibrationWarnings,
    saveWarning,
  });

  return {
    bodyText: parseResult.body,
    rawResponseText,
    state: session.state,
    commandsApplied: execResult.applied,
    commandsSkipped: execResult.skipped.length,
    memoryTextExtracted: parseResult.memory && parseResult.memory.trim().length > 0
      ? parseResult.memory
      : null,
    historyLength: session.history.length,
    sessionSaved,
    diagnostics,
    timestamp: Date.now(),
  };
}
