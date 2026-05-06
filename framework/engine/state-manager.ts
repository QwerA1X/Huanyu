// ============================================================================
// Lu_One AI Interaction Framework — State Manager (Phase 1A)
// Pure, immutable state tree management module.
// Domain-agnostic. Zero wuxia/game-specific logic.
// ============================================================================

import type {
  StateSchema, StateTree, StateValue, FieldDefinition,
  Command, ExecutionResult, SchemaValidationDiagnostic, SchemaType
} from '../core/profile-schema';
import {
  resolveSchemaPath,
  initDefaults,
  deserializeState as deserializeStateFromSchema
} from '../core/schema-engine';

// #region Default Values

/** Return the type-appropriate default for a given schema type. */
function defaultForType(type: SchemaType): StateValue {
  switch (type) {
    case 'string':  return '';
    case 'integer': return 0;
    case 'number':  return 0;
    case 'boolean': return false;
    case 'array':   return [];
    case 'object':  return {};
  }
}

/** Return the declared field default or fall back to the type default. */
function getDefault(node: FieldDefinition): unknown {
  return node.default !== undefined ? node.default : defaultForType(node.type);
}

// #endregion

// #region Type Validation

/** Check whether a value matches the expected schema type using basic runtime checks. */
function isValidValue(value: unknown, type: SchemaType): boolean {
  switch (type) {
    case 'string':  return typeof value === 'string';
    case 'integer': return typeof value === 'number' && Number.isInteger(value);
    case 'number':  return typeof value === 'number';
    case 'boolean': return typeof value === 'boolean';
    case 'array':   return Array.isArray(value);
    case 'object':  return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}

// #endregion

// #region Initialization & Serialization

/** Initialize a state tree from a schema by delegating to schema-engine's initDefaults. */
export function initState(schema: StateSchema): StateTree {
  return initDefaults(schema);
}

/** Deep clone the state tree so callers cannot mutate internal state. */
export function getSnapshot(state: StateTree): StateTree {
  return JSON.parse(JSON.stringify(state));
}

/** Serialize a state tree to a sorted, indented JSON string. */
export function serializeState(state: StateTree): string {
  return JSON.stringify(state, Object.keys(state).sort(), 2);
}

/** Deserialize a JSON string into a state tree with validation diagnostics. */
export function deserializeState(
  data: string,
  schema: StateSchema
): { state: StateTree; diagnostics: SchemaValidationDiagnostic } {
  return deserializeStateFromSchema(data, schema);
}

// #endregion

// #region Path Navigation Helpers

/**
 * Walk the state tree along a dotted path, returning the terminal value,
 * its parent object, and the final key segment.
 *
 * When the terminal node sits inside an array (navigated via numeric index),
 * `parent` is null because arrays are not Record<string, StateValue>.
 */
function getStateValue(
  state: StateTree,
  path: string
): { value: StateValue | undefined; parent: Record<string, StateValue> | null; key: string } {
  const segments = path.split('.');
  let current: StateValue = state;
  let parent: Record<string, StateValue> | null = null;
  let key = '';

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i]!;

    if (current === null || current === undefined || typeof current !== 'object') {
      return { value: undefined, parent, key: seg };
    }

    if (Array.isArray(current)) {
      const idx = Number(seg);
      if (isNaN(idx)) {
        return { value: undefined, parent: null, key: seg };
      }
      if (i === segments.length - 1) {
        return { value: current[idx], parent: null, key: seg };
      }
      current = current[idx]!;
      parent = null;
      key = seg;
    } else {
      const record = current as Record<string, StateValue>;
      if (i === segments.length - 1) {
        return { value: record[seg], parent: record, key: seg };
      }
      parent = record;
      key = seg;
      current = record[seg]!;
    }
  }

  return { value: undefined, parent, key };
}

/**
 * Mutate the given state tree (which should already be a clone) at the
 * specified dotted path, creating intermediate objects as needed.
 * Returns the same state tree reference.
 */
function setStateValue(state: StateTree, path: string, value: StateValue): StateTree {
  const segments = path.split('.');
  let current: Record<string, StateValue> = state;

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i]!;

    if (i === segments.length - 1) {
      // Terminal segment — set the value
      current[seg] = value;
    } else {
      // Intermediate segment — ensure a non-array object exists
      let next = current[seg];
      if (next === undefined || next === null || typeof next !== 'object' || Array.isArray(next)) {
        next = {};
        current[seg] = next;
      }
      current = next as Record<string, StateValue>;
    }
  }

  return state;
}

// #endregion

// #region Command Application

function makeResult(
  success: boolean,
  cmd: Command,
  previousValue: unknown = undefined,
  newValue: unknown = undefined,
  error?: string
): ExecutionResult {
  return {
    success,
    path: cmd.key,
    action: cmd.action,
    previousValue,
    newValue,
    ...(error !== undefined ? { error } : {}),
  };
}

/**
 * Apply a single command to the state tree against the given schema.
 * Never mutates the input state — always returns a new state tree.
 *
 * On failure the original (unmodified) state is returned alongside the
 * error ExecutionResult.
 */
export function applyCommandToState(
  cmd: Command,
  schema: StateSchema,
  state: StateTree
): { state: StateTree; result: ExecutionResult } {
  // Resolve the command path against the schema
  const resolved = resolveSchemaPath(schema, cmd.key);
  if (!resolved) {
    return {
      state,
      result: makeResult(false, cmd, undefined, undefined, 'path_not_found'),
    };
  }

  const node = resolved.node;

  // Check writability
  if (node.writable !== true) {
    return {
      state,
      result: makeResult(false, cmd, undefined, undefined, 'not_writable'),
    };
  }

  // Validate the incoming value type against the schema node type.
  // Skip for 'delete' — deletion does not carry a value payload to validate.
  if (cmd.action !== 'delete') {
    if (!isValidValue(cmd.value, node.type)) {
      return {
        state,
        result: makeResult(false, cmd, undefined, undefined, 'type_mismatch'),
      };
    }
  }

  // Clone state so the input is never mutated
  const cloned = getSnapshot(state);

  // Read the existing value before we mutate
  const { value: currentValue } = getStateValue(cloned, cmd.key);

  let newValue: unknown;

  switch (cmd.action) {
    // -----------------------------------------------------
    // SET — replace the value at path
    // -----------------------------------------------------
    case 'set': {
      setStateValue(cloned, cmd.key, cmd.value as StateValue);
      newValue = cmd.value;
      break;
    }

    // -----------------------------------------------------
    // ADD — increment a numeric field
    // -----------------------------------------------------
    case 'add': {
      const current = typeof currentValue === 'number' ? currentValue : 0;
      newValue = current + (cmd.value as number);
      setStateValue(cloned, cmd.key, newValue as StateValue);
      break;
    }

    // -----------------------------------------------------
    // SUB — decrement a numeric field
    // -----------------------------------------------------
    case 'sub': {
      const current = typeof currentValue === 'number' ? currentValue : 0;
      newValue = current - (cmd.value as number);
      setStateValue(cloned, cmd.key, newValue as StateValue);
      break;
    }

    // -----------------------------------------------------
    // PUSH — append a value to an array field
    // -----------------------------------------------------
    case 'push': {
      if (!Array.isArray(currentValue)) {
        return {
          state,
          result: makeResult(false, cmd, currentValue, undefined, 'type_mismatch'),
        };
      }
      const arr = [...currentValue, cmd.value as StateValue];
      setStateValue(cloned, cmd.key, arr);
      newValue = cmd.value;
      break;
    }

    // -----------------------------------------------------
    // DELETE — reset the field to its type (or declared) default
    // -----------------------------------------------------
    case 'delete': {
      const defaultValue = getDefault(node);
      const parts = cmd.key.split('.');

      if (parts.length === 1) {
        // Root-level key — operate directly on the cloned state tree
        const prev = cloned[cmd.key];
        delete cloned[cmd.key];
        cloned[cmd.key] = defaultValue as StateValue;
        return {
          state: cloned,
          result: makeResult(true, cmd, prev, defaultValue),
        };
      }

      // Nested key — navigate to the parent object
      const parentPath = parts.slice(0, -1).join('.');
      const fieldName = parts[parts.length - 1]!;
      const { parent } = getStateValue(cloned, parentPath);

      if (parent === null) {
        return {
          state,
          result: makeResult(false, cmd, currentValue, undefined, 'path_not_found'),
        };
      }

      const prev = parent[fieldName];
      delete parent[fieldName];
      parent[fieldName] = defaultValue as StateValue;
      newValue = defaultValue;
      break;
    }

    // -----------------------------------------------------
    // Unknown action
    // -----------------------------------------------------
    default:
      return {
        state,
        result: makeResult(false, cmd, currentValue, undefined, 'invalid_action'),
      };
  }

  return {
    state: cloned,
    result: makeResult(true, cmd, currentValue, newValue),
  };
}

// #endregion
