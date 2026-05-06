// ============================================================================
// Lu_One AI Interaction Framework — Command Processor (Phase 1A)
// Parses, validates, and executes AI commands against the live state tree.
// Enforces ALL Section 10 safety boundaries from the design document.
// Domain-agnostic. Zero wuxia/game-specific logic.
// ============================================================================

import type {
  StateSchema,
  StateTree,
  Command,
  CommandAction,
  ValidationResult,
  ValidationError,
  ExecutionResult,
  SkippedCommand,
  ParserConfig,
} from '../core/profile-schema';
import { resolveSchemaPath, validateValue } from '../core/schema-engine';
import { applyCommandToState } from './state-manager';
import { parseResponse } from '../core/response-parser';

// ============================================================================
// Constants
// ============================================================================

/** Complete set of recognised command actions. */
const VALID_ACTIONS: ReadonlySet<string> = new Set<CommandAction>([
  'set',
  'add',
  'push',
  'delete',
  'sub',
]);

/** Action names that require the target node to be numeric (integer or number). */
const NUMERIC_ACTIONS: ReadonlySet<string> = new Set(['add', 'sub']);

// ============================================================================
// Public API
// ============================================================================

/**
 * Parse AI response text into an array of Command objects using the
 * configured parser pipeline.
 *
 * Delegates to `parseResponse` which dispatches to the correct parser
 * (tag-protocol, JSON-structured, markdown-blocks, or passthrough) and
 * applies fallback / repair as needed.
 *
 * Returns an empty array when no commands are found.
 */
export function parseCommands(
  responseText: string,
  parserConfig: ParserConfig,
): Command[] {
  const result = parseResponse(responseText, parserConfig);
  return result.commands ?? [];
}

/**
 * Validate a single Command against the profile's StateSchema.
 *
 * Safety checks performed (Section 10 boundaries):
 *   1. Target path must exist in the schema (path_not_found).
 *   2. Target field must be marked writable (not_writable).
 *   3. Action must be one of: set, add, push, delete, sub (invalid_action).
 *   4. "add" / "sub" require numeric target types (invalid_action).
 *   5. "push" requires the target to be an array (invalid_action).
 *   6. Value type must match the schema node type (type_mismatch).
 *   7. Value must satisfy minimum / maximum / enum / format constraints.
 *
 * Returns a ValidationResult with `valid: true` and an empty errors array
 * when the command passes all checks.
 */
export function validateCommand(
  cmd: Command,
  schema: StateSchema,
): ValidationResult {
  // --- 1. Resolve the command's key path against the schema ---
  const resolved = resolveSchemaPath(schema, cmd.key);
  if (!resolved) {
    return {
      valid: false,
      errors: [
        {
          path: cmd.key,
          message: 'Path does not exist in schema',
          code: 'path_not_found',
        },
      ],
    };
  }

  const { node } = resolved;

  // --- 2. Enforce writability ---
  if (node.writable !== true) {
    return {
      valid: false,
      errors: [
        {
          path: cmd.key,
          message: 'Field is not writable',
          code: 'not_writable',
        },
      ],
    };
  }

  // --- 3. Validate the action itself ---

  // 3a. Unknown action
  if (!VALID_ACTIONS.has(cmd.action)) {
    return {
      valid: false,
      errors: [
        {
          path: cmd.key,
          message: 'Action incompatible with field type',
          code: 'invalid_action',
        },
      ],
    };
  }

  // 3b. Numeric-only actions on non-numeric fields
  if (
    NUMERIC_ACTIONS.has(cmd.action) &&
    node.type !== 'integer' &&
    node.type !== 'number'
  ) {
    return {
      valid: false,
      errors: [
        {
          path: cmd.key,
          message: 'Action incompatible with field type',
          code: 'invalid_action',
        },
      ],
    };
  }

  // 3c. Push requires array target
  if (cmd.action === 'push' && node.type !== 'array') {
    return {
      valid: false,
      errors: [
        {
          path: cmd.key,
          message: 'Action incompatible with field type',
          code: 'invalid_action',
        },
      ],
    };
  }

  // --- 4. Validate the value against the schema node ---
  return validateValue(cmd.value, node, cmd.key);
}

/**
 * Execute a batch of commands against the live state tree.
 *
 * Each command is validated individually against the schema before
 * application.  Invalid commands are SKIPPED INDIVIDUALLY — a single
 * bad command never rejects the entire batch.
 *
 * The state tree is threaded through: each successfully applied command
 * updates the state for the next command in the batch.
 *
 * Returns:
 *   - `state`: the final state tree after all valid commands are applied.
 *   - `applied`: count of commands that were successfully executed.
 *   - `skipped`: array of commands that were rejected with their raw JSON
 *     and a human-readable reason.
 *   - `diagnostics`: per-turn metadata mirroring TurnDiagnostics fields.
 */
export function executeCommands(
  cmds: Command[],
  schema: StateSchema,
  state: StateTree,
): {
  state: StateTree;
  applied: number;
  skipped: SkippedCommand[];
  diagnostics: { skippedCommands: SkippedCommand[]; repairApplied: boolean };
} {
  let currentState = state;
  const skipped: SkippedCommand[] = [];
  let applied = 0;

  for (const cmd of cmds) {
    const validation = validateCommand(cmd, schema);

    if (!validation.valid) {
      skipped.push({
        raw: JSON.stringify(cmd),
        reason: validation.errors[0]?.message || 'Unknown error',
      });
      continue;
    }

    const { state: nextState, result } = applyCommandToState(
      cmd,
      schema,
      currentState,
    );

    if (result.success) {
      currentState = nextState;
      applied++;
    } else {
      skipped.push({
        raw: JSON.stringify(cmd),
        reason: result.error || 'Unknown error',
      });
    }
  }

  return {
    state: currentState,
    applied,
    skipped,
    diagnostics: {
      skippedCommands: skipped,
      repairApplied: false,
    },
  };
}

/**
 * Validate an entire array of commands against the profile schema without
 * executing them.
 *
 * Each command is validated independently.  The overall `valid` flag is
 * `true` only when every single command passes validation.
 */
export function validateCommands(
  cmds: Command[],
  schema: StateSchema,
): { valid: boolean; results: ValidationResult[] } {
  const results: ValidationResult[] = cmds.map((cmd) =>
    validateCommand(cmd, schema),
  );

  const valid = results.every((r) => r.valid);

  return { valid, results };
}
