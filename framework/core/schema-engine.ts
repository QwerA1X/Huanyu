// ============================================================================
// Lu_One AI Interaction Framework — Schema Engine (Phase 1A)
// Schema validation, state initialisation, path resolution, value validation,
// calibration, and serialization.
// Domain-agnostic. Zero wuxia/game-specific logic.
// ============================================================================

import type {
  StateSchema,
  StateTree,
  FieldDefinition,
  CalibrateConfig,
  ValidationResult,
  ValidationError,
  SchemaValidationDiagnostic,
  ResolvedSchemaPath,
  HookResult,
  InteractionProfile,
} from './profile-schema';

// ============================================================================
// Constants
// ============================================================================

const VALID_SCHEMA_TYPES = new Set<string>([
  'string', 'integer', 'number', 'boolean', 'object', 'array',
]);

const VALID_FORMAT_VALIDATORS = new Set<string>([
  'integer', 'positive', 'non-empty-string',
]);

const MAX_RECURSION_DEPTH = 20;

// ============================================================================
// Internal Helpers (private, not exported)
// ============================================================================

/**
 * Deep-clone a value to prevent mutation of source objects.
 * Handles primitives, arrays, and plain objects.
 */
function deepClone<T>(value: T): T {
  if (value === null || value === undefined || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => deepClone(item)) as unknown as T;
  }
  const cloned: Record<string, unknown> = {};
  for (const key of Object.keys(value as Record<string, unknown>)) {
    cloned[key] = deepClone((value as Record<string, unknown>)[key]);
  }
  return cloned as T;
}

/**
 * Check whether a value's runtime type matches the declared schema type.
 * Used for default-value type-matching and enum-vs-type checks.
 */
function typeMatches(value: unknown, schemaType: string): boolean {
  if (value === null || value === undefined) {
    return false;
  }
  switch (schemaType) {
    case 'string':
      return typeof value === 'string';
    case 'integer':
      return typeof value === 'number' && Number.isInteger(value);
    case 'number':
      return typeof value === 'number';
    case 'boolean':
      return typeof value === 'boolean';
    case 'object':
      return typeof value === 'object' && !Array.isArray(value);
    case 'array':
      return Array.isArray(value);
    default:
      return false;
  }
}

/**
 * Return the default value for a single FieldDefinition node.
 * If `node.default` is defined and type-matches, return a deep-cloned copy
 * of it. Otherwise, return the type-appropriate zero value.
 *
 * NOTE: This returns a shallow zero value for objects (i.e. `{}`).
 * Callers that need recursively built object defaults should use
 * `buildDefaultRecursive` instead.
 */
function getDefaultValue(node: FieldDefinition): unknown {
  if (node.default !== undefined) {
    if (typeMatches(node.default, node.type)) {
      return deepClone(node.default);
    }
  }
  return zeroValueForType(node.type);
}

/** Return the type-appropriate zero / empty value. */
function zeroValueForType(type: string): unknown {
  switch (type) {
    case 'string':
      return '';
    case 'integer':
      return 0;
    case 'number':
      return 0;
    case 'boolean':
      return false;
    case 'array':
      return [];
    case 'object':
      return {};
    default:
      return null;
  }
}

/**
 * Recursively build a default value for a FieldDefinition, walking into
 * object properties and array items as needed.  Used by `initDefaults`.
 */
function buildDefaultRecursive(def: FieldDefinition): unknown {
  // If the schema defines a type-matching default, deep-clone and use it.
  if (def.default !== undefined && typeMatches(def.default, def.type)) {
    return deepClone(def.default);
  }

  switch (def.type) {
    case 'string':
      return '';
    case 'integer':
      return 0;
    case 'number':
      return 0;
    case 'boolean':
      return false;
    case 'array':
      return [];
    case 'object': {
      if (def.properties) {
        const obj: Record<string, unknown> = {};
        for (const [propKey, propDef] of Object.entries(def.properties)) {
          obj[propKey] = buildDefaultRecursive(propDef);
        }
        return obj;
      }
      return {};
    }
    default:
      return null;
  }
}

/**
 * Resolve calibration bounds (min / max) for a clamp rule.
 * `maxField` is resolved from the live state tree when present.
 */
function resolveCalibrationBounds(
  state: StateTree,
  calibrate: CalibrateConfig,
): { min: number | undefined; max: number | undefined } {
  const result: { min: number | undefined; max: number | undefined } = {
    min: calibrate.clamp?.min,
    max: calibrate.clamp?.max,
  };

  if (calibrate.clamp?.maxField) {
    const resolved = resolveStatePath(state, calibrate.clamp.maxField);
    if (typeof resolved === 'number') {
      result.max = resolved;
    }
    // If path does not resolve to a number we leave max unchanged.
  }

  return result;
}

/** Resolve a dot-notation path against a state tree. Returns undefined if any segment breaks. */
function resolveStatePath(state: StateTree, path: string): unknown {
  const parts = path.split('.');
  let current: unknown = state;
  for (const part of parts) {
    if (current === null || typeof current !== 'object') {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

/**
 * Recursively validate a single FieldDefinition node.
 * Appends errors (blocking) and warnings (non-blocking) to the provided lists.
 */
function validateFieldDefinition(
  def: FieldDefinition,
  path: string,
  errors: ValidationError[],
  warnings: ValidationError[],
  depth: number,
): void {
  if (depth > MAX_RECURSION_DEPTH) {
    errors.push({
      path,
      message: `Maximum recursion depth exceeded (${MAX_RECURSION_DEPTH})`,
      code: 'unknown_error',
    });
    return;
  }

  // --- type must be a valid SchemaType ---
  if (!VALID_SCHEMA_TYPES.has(def.type)) {
    errors.push({
      path,
      message: `Invalid type "${def.type}" at "${path}". Must be one of: string, integer, number, boolean, object, array`,
      code: 'type_mismatch',
    });
    return; // Cannot meaningfully validate the rest without a known type
  }

  // --- object: must have non-empty properties ---
  if (def.type === 'object') {
    if (
      !def.properties ||
      typeof def.properties !== 'object' ||
      Object.keys(def.properties).length === 0
    ) {
      errors.push({
        path,
        message: `Object node "${path}" must have non-empty "properties"`,
        code: 'missing_required',
      });
    } else {
      // required entries must be actual keys in properties
      if (def.required) {
        for (const req of def.required) {
          if (!(req in def.properties)) {
            errors.push({
              path: `${path}.${req}`,
              message: `Required field "${req}" is not present in properties of "${path}"`,
              code: 'missing_required',
            });
          }
        }
      }
      // Recursively validate each child property
      for (const [propName, propDef] of Object.entries(def.properties)) {
        const childPath = path ? `${path}.${propName}` : propName;
        validateFieldDefinition(propDef, childPath, errors, warnings, depth + 1);
      }
    }
  }

  // --- array: must have items ---
  if (def.type === 'array') {
    if (!def.items) {
      errors.push({
        path,
        message: `Array node "${path}" must have "items" defined`,
        code: 'type_mismatch',
      });
    } else {
      validateFieldDefinition(def.items, `${path}[]`, errors, warnings, depth + 1);
    }
  }

  // --- enum values must match type ---
  if (def.enum) {
    for (const enumVal of def.enum) {
      if (!typeMatches(enumVal, def.type)) {
        errors.push({
          path,
          message: `Enum value at "${path}" does not match declared type "${def.type}": ${JSON.stringify(enumVal)}`,
          code: 'enum_violation',
        });
      }
    }
  }

  // --- minimum / maximum only valid for integer or number (warning otherwise) ---
  if (def.minimum !== undefined && def.type !== 'integer' && def.type !== 'number') {
    warnings.push({
      path,
      message: `"minimum" constraint on "${path}" has no effect for type "${def.type}" (only valid for integer/number)`,
      code: 'minimum_violation',
    });
  }
  if (def.maximum !== undefined && def.type !== 'integer' && def.type !== 'number') {
    warnings.push({
      path,
      message: `"maximum" constraint on "${path}" has no effect for type "${def.type}" (only valid for integer/number)`,
      code: 'maximum_violation',
    });
  }

  // --- format must be a valid FormatValidator ---
  if (def.format !== undefined && !VALID_FORMAT_VALIDATORS.has(def.format)) {
    errors.push({
      path,
      message: `Invalid format "${def.format}" at "${path}". Must be one of: integer, positive, non-empty-string`,
      code: 'format_violation',
    });
  }

  // --- calibrate.clamp requires integer or number type (warning otherwise) ---
  if (def.calibrate?.clamp && def.type !== 'integer' && def.type !== 'number') {
    warnings.push({
      path,
      message: `"calibrate.clamp" on "${path}" has no effect for type "${def.type}" (only valid for integer/number)`,
      code: 'unknown_error',
    });
  }

  // --- memoryArchive without writable → warning ---
  if (def.memoryArchive && !def.writable) {
    warnings.push({
      path,
      message: `"memoryArchive" is set on "${path}" but the field is not marked writable`,
      code: 'not_writable',
    });
  }
}

// ============================================================================
// Public API
// ============================================================================

/**
 * Validate a raw value as a StateSchema definition.
 *
 * Accepts unknown input.  Checks that the value is a non-null object, that
 * every top-level key has `type: "object"` with a non-empty `properties`,
 * and recursively validates each FieldDefinition up to a maximum depth of 20.
 *
 * Returns all errors (blocking) and warnings (non-blocking).
 */
export function validateSchema(schema: unknown): SchemaValidationDiagnostic {
  const errors: ValidationError[] = [];
  const warnings: ValidationError[] = [];

  if (schema === null || typeof schema !== 'object') {
    errors.push({
      path: '',
      message: 'Schema must be a non-null object',
      code: 'unknown_error',
    });
    return { valid: false, errors, warnings };
  }

  const schemaObj = schema as Record<string, unknown>;

  for (const [key, value] of Object.entries(schemaObj)) {
    if (value === null || typeof value !== 'object') {
      errors.push({
        path: key,
        message: `Schema key "${key}" must be a non-null object`,
        code: 'type_mismatch',
      });
      continue;
    }

    const def = value as Record<string, unknown>;

    // Every top-level key must have type "object"
    if (def.type !== 'object') {
      errors.push({
        path: key,
        message: `Top-level key "${key}" must have type "object", got "${String(def.type)}"`,
        code: 'type_mismatch',
      });
      continue;
    }

    // Top-level object must have non-empty properties
    const properties = def.properties as Record<string, unknown> | undefined;
    if (
      !properties ||
      typeof properties !== 'object' ||
      Object.keys(properties).length === 0
    ) {
      errors.push({
        path: key,
        message: `Top-level key "${key}" must have non-empty "properties"`,
        code: 'missing_required',
      });
      continue;
    }

    // Recursively validate the field definition
    validateFieldDefinition(
      def as unknown as FieldDefinition,
      key,
      errors,
      warnings,
      0,
    );
  }

  return { valid: errors.length === 0, errors, warnings };
}

/**
 * Validate a raw value as an InteractionProfile.
 *
 * Checks that the value is a non-null object with the required top-level
 * fields (`id`, `name`, `version`, `schema`, `promptSlots`, `parser`), then
 * delegates to `validateSchema` for the embedded schema.
 */
export function validateProfile(profile: unknown): SchemaValidationDiagnostic {
  const errors: ValidationError[] = [];
  const warnings: ValidationError[] = [];

  if (profile === null || typeof profile !== 'object') {
    errors.push({
      path: '',
      message: 'Profile must be a non-null object',
      code: 'unknown_error',
    });
    return { valid: false, errors, warnings };
  }

  const p = profile as Record<string, unknown>;

  // Required top-level fields
  const requiredFields: Array<{ key: string; type: string }> = [
    { key: 'id', type: 'string' },
    { key: 'name', type: 'string' },
    { key: 'version', type: 'string' },
    { key: 'schema', type: 'object' },
    { key: 'promptSlots', type: 'array' },
    { key: 'parser', type: 'object' },
  ];

  for (const { key, type } of requiredFields) {
    if (!(key in p)) {
      errors.push({
        path: key,
        message: `Profile is missing required field "${key}"`,
        code: 'missing_required',
      });
      continue;
    }
    const val = p[key];
    if (type === 'array') {
      if (!Array.isArray(val)) {
        errors.push({
          path: key,
          message: `Profile field "${key}" must be an array`,
          code: 'type_mismatch',
        });
      }
    } else if (typeof val !== type || val === null) {
      errors.push({
        path: key,
        message: `Profile field "${key}" must be of type "${type}"`,
        code: 'type_mismatch',
      });
    }
  }

  // Validate the embedded schema
  if (p.schema && typeof p.schema === 'object' && !Array.isArray(p.schema)) {
    const schemaDiag = validateSchema(p.schema);
    for (const e of schemaDiag.errors) {
      errors.push({
        ...e,
        path: e.path ? `schema.${e.path}` : 'schema',
      });
    }
    for (const w of schemaDiag.warnings) {
      warnings.push({
        ...w,
        path: w.path ? `schema.${w.path}` : 'schema',
      });
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}

/**
 * Create a default StateTree from a StateSchema.
 *
 * Walks every top-level key and recursively builds its default value:
 *   - If a `default` is defined and type-matches, a deep-cloned copy is used.
 *   - Otherwise the type-appropriate zero value is used ("" for string,
 *     0 for integer/number, false for boolean, [] for array, {} for object).
 *
 * Does NOT mutate the schema parameter.
 */
export function initDefaults(schema: StateSchema): StateTree {
  const state: StateTree = {};
  for (const [key, def] of Object.entries(schema)) {
    state[key] = buildDefaultRecursive(def) as StateTree[string];
  }
  return state;
}

/**
 * Resolve a dot-notation path against a StateSchema and return the
 * corresponding schema node with its parent context.
 *
 *   - First segment is a top-level key in the schema.
 *   - Subsequent segments walk through `properties` of object nodes.
 *   - Returns `null` if any segment fails to resolve.
 *   - An empty path always returns `null`.
 */
export function resolveSchemaPath(
  schema: StateSchema,
  path: string,
): ResolvedSchemaPath | null {
  if (!path || path.trim().length === 0) {
    return null;
  }

  const parts = path.split('.');
  const rootKey = parts[0];
  if (!rootKey) {
    return null;
  }
  let currentNode: FieldDefinition | undefined = schema[rootKey];

  if (!currentNode) {
    return null;
  }

  // Single segment — root key
  if (parts.length === 1) {
    return {
      node: currentNode,
      parentPath: '',
      fieldName: rootKey,
    };
  }

  // Walk through intermediate object nodes
  let parentPath = rootKey;
  for (let i = 1; i < parts.length; i++) {
    const segment = parts[i];
    if (!segment) return null;

    if (currentNode.type !== 'object' || !currentNode.properties) {
      return null; // Cannot walk into a non-object node
    }

    const nextNode: FieldDefinition | undefined = currentNode.properties[segment];
    if (!nextNode) {
      return null; // Path segment does not exist
    }

    if (i === parts.length - 1) {
      // Final segment — this is the target field
      return {
        node: nextNode,
        parentPath,
        fieldName: segment,
      };
    }

    currentNode = nextNode;
    parentPath = parentPath ? `${parentPath}.${segment}` : segment;
  }

  return null;
}

/**
 * Validate a runtime value against a FieldDefinition node.
 *
 * Checks performed (returns ALL errors, not just the first):
 *   - null is always rejected
 *   - Type match: typeof for primitives, Array.isArray for array,
 *     plain-object check for object; `integer` requires Number.isInteger
 *   - Format validators: integer, positive (> 0), non-empty-string (length > 0)
 *   - Numeric constraints: minimum (>=), maximum (<=)
 *   - Enum constraint: value must be in the allowed set
 *   - Object nodes: required fields must be present, each property
 *     is recursively validated
 *   - Array nodes: each element is recursively validated against `items`
 */
export function validateValue(
  value: unknown,
  node: FieldDefinition,
  path?: string,
): ValidationResult {
  const errors: ValidationError[] = [];
  const basePath = path ?? '';

  // --- null is always rejected ---
  if (value === null) {
    errors.push({
      path: basePath,
      message: 'Value is null (null values are not accepted)',
      code: 'type_mismatch',
    });
    return { valid: false, errors };
  }

  // --- Type check ---
  let typeMismatch = false;
  switch (node.type) {
    case 'string':
      if (typeof value !== 'string') {
        errors.push({
          path: basePath,
          message: `Expected string, got ${typeof value}`,
          code: 'type_mismatch',
        });
        typeMismatch = true;
      }
      break;
    case 'integer':
      if (typeof value !== 'number' || !Number.isInteger(value)) {
        errors.push({
          path: basePath,
          message: `Expected integer, got ${typeof value}`,
          code: 'type_mismatch',
        });
        typeMismatch = true;
      }
      break;
    case 'number':
      if (typeof value !== 'number') {
        errors.push({
          path: basePath,
          message: `Expected number, got ${typeof value}`,
          code: 'type_mismatch',
        });
        typeMismatch = true;
      }
      break;
    case 'boolean':
      if (typeof value !== 'boolean') {
        errors.push({
          path: basePath,
          message: `Expected boolean, got ${typeof value}`,
          code: 'type_mismatch',
        });
        typeMismatch = true;
      }
      break;
    case 'array':
      if (!Array.isArray(value)) {
        errors.push({
          path: basePath,
          message: `Expected array, got ${typeof value}`,
          code: 'type_mismatch',
        });
        typeMismatch = true;
      }
      break;
    case 'object':
      if (typeof value !== 'object' || Array.isArray(value)) {
        errors.push({
          path: basePath,
          message: `Expected object, got ${typeof value}`,
          code: 'type_mismatch',
        });
        typeMismatch = true;
      }
      break;
    default:
      // Unknown type — cannot validate further but this is not a value error;
      // schema validation should have caught the invalid type.
      break;
  }

  // If the type itself is wrong, stop further checks to avoid cascading errors
  // (e.g. trying to read .length on a non-string for "non-empty-string").
  if (typeMismatch) {
    return { valid: false, errors };
  }

  // --- Format validators ---
  if (node.format) {
    switch (node.format) {
      case 'integer':
        if (typeof value === 'number' && !Number.isInteger(value)) {
          errors.push({
            path: basePath,
            message: 'Value must be an integer',
            code: 'format_violation',
          });
        }
        break;
      case 'positive':
        if (typeof value === 'number' && value <= 0) {
          errors.push({
            path: basePath,
            message: 'Value must be positive (> 0)',
            code: 'format_violation',
          });
        }
        break;
      case 'non-empty-string':
        if (typeof value === 'string' && (value as string).length === 0) {
          errors.push({
            path: basePath,
            message: 'String must not be empty',
            code: 'format_violation',
          });
        }
        break;
    }
  }

  // --- Numeric constraints ---
  if (node.type === 'integer' || node.type === 'number') {
    const numVal = value as number;
    if (typeof numVal === 'number') {
      if (node.minimum !== undefined && numVal < node.minimum) {
        errors.push({
          path: basePath,
          message: `Value ${numVal} is below minimum ${node.minimum}`,
          code: 'minimum_violation',
        });
      }
      if (node.maximum !== undefined && numVal > node.maximum) {
        errors.push({
          path: basePath,
          message: `Value ${numVal} exceeds maximum ${node.maximum}`,
          code: 'maximum_violation',
        });
      }
    }
  }

  // --- Enum constraint ---
  if (node.enum) {
    const allowed = node.enum;
    let found = false;
    for (const allowedVal of allowed) {
      if (value === allowedVal) {
        found = true;
        break;
      }
      // Special: NaN !== NaN — use Number.isNaN for numeric comparisons
      if (typeof value === 'number' && typeof allowedVal === 'number' && Number.isNaN(value) && Number.isNaN(allowedVal)) {
        found = true;
        break;
      }
    }
    if (!found) {
      errors.push({
        path: basePath,
        message: `Value ${JSON.stringify(value)} is not in the allowed enum values`,
        code: 'enum_violation',
      });
    }
  }

  // --- Object: check required fields and recursively validate properties ---
  if (node.type === 'object' && typeof value === 'object' && value !== null) {
    const obj = value as Record<string, unknown>;
    if (node.required) {
      for (const req of node.required) {
        if (!(req in obj)) {
          errors.push({
            path: basePath ? `${basePath}.${req}` : req,
            message: `Required field "${req}" is missing`,
            code: 'missing_required',
          });
        }
      }
    }
    if (node.properties) {
      for (const [propName, propDef] of Object.entries(node.properties)) {
        if (propName in obj) {
          const childPath = basePath ? `${basePath}.${propName}` : propName;
          const childResult = validateValue(obj[propName], propDef, childPath);
          for (const e of childResult.errors) {
            errors.push(e);
          }
        }
      }
    }
  }

  // --- Array: validate each element recursively ---
  if (node.type === 'array' && Array.isArray(value)) {
    if (node.items) {
      const arr = value as unknown[];
      for (let i = 0; i < arr.length; i++) {
        const elemPath = `${basePath}[${i}]`;
        const elemResult = validateValue(arr[i], node.items, elemPath);
        for (const e of elemResult.errors) {
          errors.push(e);
        }
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Run auto-calibration hooks against the current state tree.
 *
 * Phase 1A: only `calibrate.clamp` is processed. `calibrate.sync` is
 * silently skipped (no error, no warning, no correction).
 *
 * For each node that has `calibrate.clamp`:
 *   - Resolves `min` (static) and `max` (static or via `maxField`).
 *   - If value < min, clamps to min and records a correction.
 *   - If value > max, clamps to max and records a correction.
 *   - If `maxField` path does not resolve to a number, the clamp for
 *     that field is silently skipped.
 *   - Detects circular `maxField` references (single pass, breaks on cycle).
 *
 * The original state tree is NOT mutated.  Corrections are returned as
 * `HookResult` records; the caller is responsible for applying them if desired.
 */
export function runCalibrations(
  state: StateTree,
  schema: StateSchema,
): HookResult[] {
  const corrections: Array<{
    path: string;
    from: unknown;
    to: unknown;
    reason: string;
  }> = [];

  /** Tracks paths already visited for maxField resolution (cycle detection). */
  const visitedMaxFields = new Set<string>();

  /**
   * Walk a set of properties within a state subtree, collecting clamp
   * corrections.  `parentPath` is the dot-notation prefix for the current
   * level (empty string for top-level keys).
   */
  function walkProperties(
    stateObj: Record<string, unknown>,
    properties: Record<string, FieldDefinition>,
    parentPath: string,
  ): void {
    for (const [propName, propDef] of Object.entries(properties)) {
      const fullPath = parentPath ? `${parentPath}.${propName}` : propName;
      const value = stateObj[propName];

      if (value === undefined || value === null) {
        continue;
      }

      // --- Phase 1A: clamp ---
      // calibrate.sync is silently skipped (not even checked).
      if (propDef.calibrate?.clamp) {
        // clamp only applies to integer / number
        if (propDef.type === 'integer' || propDef.type === 'number') {
          const clamp = propDef.calibrate.clamp;

          // Cycle detection for maxField references
          if (clamp.maxField) {
            if (visitedMaxFields.has(fullPath)) {
              // Cycle detected — skip this field's clamp entirely
              continue;
            }
            visitedMaxFields.add(fullPath);
          }

          const bounds = resolveCalibrationBounds(state /* full tree */, propDef.calibrate);
          const numVal = value as number;

          if (typeof numVal === 'number' && !Number.isNaN(numVal)) {
            if (bounds.min !== undefined && numVal < bounds.min) {
              corrections.push({
                path: fullPath,
                from: numVal,
                to: bounds.min,
                reason: `Clamped to minimum ${bounds.min}`,
              });
            } else if (bounds.max !== undefined && numVal > bounds.max) {
              corrections.push({
                path: fullPath,
                from: numVal,
                to: bounds.max,
                reason: `Clamped to maximum ${bounds.max}`,
              });
            }
          }
        }
      }

      // Recurse into nested objects
      if (
        propDef.type === 'object' &&
        propDef.properties &&
        typeof value === 'object' &&
        value !== null &&
        !Array.isArray(value)
      ) {
        walkProperties(value as Record<string, unknown>, propDef.properties, fullPath);
      }
    }
  }

  // Walk top-level keys
  for (const [key, def] of Object.entries(schema)) {
    const value = state[key];

    if (value === undefined || value === null) {
      continue;
    }

    // Top-level clamp
    if (def.calibrate?.clamp) {
      if (def.type === 'integer' || def.type === 'number') {
        const clamp = def.calibrate.clamp;

        if (clamp.maxField) {
          if (visitedMaxFields.has(key)) {
            continue;
          }
          visitedMaxFields.add(key);
        }

        const bounds = resolveCalibrationBounds(state, def.calibrate);
        const numVal = value as number;

        if (typeof numVal === 'number' && !Number.isNaN(numVal)) {
          if (bounds.min !== undefined && numVal < bounds.min) {
            corrections.push({
              path: key,
              from: numVal,
              to: bounds.min,
              reason: `Clamped to minimum ${bounds.min}`,
            });
          } else if (bounds.max !== undefined && numVal > bounds.max) {
            corrections.push({
              path: key,
              from: numVal,
              to: bounds.max,
              reason: `Clamped to maximum ${bounds.max}`,
            });
          }
        }
      }
    }

    // Recurse into top-level object values
    if (
      def.type === 'object' &&
      def.properties &&
      typeof value === 'object' &&
      value !== null &&
      !Array.isArray(value)
    ) {
      walkProperties(value as Record<string, unknown>, def.properties, key);
    }
  }

  const results: HookResult[] = [];
  if (corrections.length > 0) {
    results.push({ type: 'calibration', corrections });
  }
  return results;
}

/**
 * Serialize a StateTree to a deterministic JSON string.
 *
 * Keys are sorted alphabetically at every nesting level to produce a
 * stable, diff-friendly output. Uses 2-space indentation.
 */
export function serializeState(state: StateTree): string {
  return JSON.stringify(state, sortKeysReplacer, 2);
}

/**
 * JSON.stringify replacer that returns a new object with alphabetically
 * sorted keys for every plain object encountered.
 */
function sortKeysReplacer(_key: string, value: unknown): unknown {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    const rec = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    const keys = Object.keys(rec).sort();
    for (const k of keys) {
      sorted[k] = rec[k];
    }
    return sorted;
  }
  return value;
}

/**
 * Deserialize a JSON string into a StateTree, validating and normalising
 * it against the provided schema.
 *
 * - JSON.parse failures fall back to `initDefaults(schema)` and report a
 *   parse error.
 * - Each top-level key is validated against its schema definition; errors
 *   are collected but the value is retained on a best-effort basis.
 * - Missing top-level keys are filled from defaults.
 * - Unknown keys (present in the data but not in the schema) are stripped
 *   and reported as warnings.
 */
export function deserializeState(
  data: string,
  schema: StateSchema,
): { state: StateTree; diagnostics: SchemaValidationDiagnostic } {
  const diagnostics: SchemaValidationDiagnostic = {
    valid: true,
    errors: [],
    warnings: [],
  };

  let parsed: unknown;
  try {
    parsed = JSON.parse(data);
  } catch (e: unknown) {
    const state = initDefaults(schema);
    diagnostics.valid = false;
    diagnostics.errors.push({
      path: '',
      message: `Failed to parse state data: ${e instanceof Error ? e.message : String(e)}`,
      code: 'unknown_error',
    });
    return { state, diagnostics };
  }

  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    const state = initDefaults(schema);
    diagnostics.valid = false;
    diagnostics.errors.push({
      path: '',
      message: 'Deserialized state must be a non-null plain object',
      code: 'type_mismatch',
    });
    return { state, diagnostics };
  }

  const parsedObj = parsed as Record<string, unknown>;
  const state: StateTree = {};

  // Process every key defined in the schema
  for (const [key, def] of Object.entries(schema)) {
    if (key in parsedObj) {
      const value = parsedObj[key];
      const validationResult = validateValue(value, def, key);
      if (!validationResult.valid) {
        for (const e of validationResult.errors) {
          diagnostics.errors.push(e);
        }
        diagnostics.valid = false;
      }
      // Best-effort: keep the value even if it fails validation
      state[key] = value as StateTree[string];
    } else {
      // Missing key — fill from schema defaults (recursive)
      state[key] = buildDefaultRecursive(def) as StateTree[string];
    }
  }

  // Detect and warn about unknown keys
  for (const key of Object.keys(parsedObj)) {
    if (!(key in schema)) {
      diagnostics.warnings.push({
        path: key,
        message: `Unknown key "${key}" stripped from state (not defined in schema)`,
        code: 'path_not_found',
      });
    }
  }

  return { state, diagnostics };
}
