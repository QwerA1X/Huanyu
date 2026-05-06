// ============================================================================
// Lu_One AI Interaction Framework — Prompt Assembler
// Resolves prompt slots, template variables, and assembles the system prompt.
// Domain-agnostic. Zero wuxia/game-specific logic.
// ============================================================================

import type {
  InteractionProfile,
  PromptSlot,
  PromptContext,
  PromptScope,
  PromptAssemblerResult,
  StateTree,
  Message,
  MemoryEntry,
  SlotCondition,
} from './profile-schema';

// ---------------------------------------------------------------------------
// Sentinel
// ---------------------------------------------------------------------------

const UNRESOLVED_SENTINEL = Symbol('unresolved');

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Assembles the full system prompt for a turn by iterating the profile's
 * prompt slots, resolving scope/condition gates, and expanding template
 * variables against the live context.
 */
export function assemblePrompt(
  profile: InteractionProfile,
  context: PromptContext,
): PromptAssemblerResult {
  const slots = [...profile.promptSlots].sort((a, b) => {
    if (a.position !== b.position) return a.position - b.position;
    // Tie-break by id for deterministic ordering
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });

  const resolvedSections: string[] = [];
  const unresolvedVariables: PromptAssemblerResult['diagnostics']['unresolvedVariables'] = [];
  const skippedSlots: PromptAssemblerResult['diagnostics']['skippedSlots'] = [];
  let resolvedSlotCount = 0;

  for (const slot of slots) {
    // 1. Scope gate
    const customScopeParam =
      slot.scope === 'custom' ? slot.scope : undefined;
    if (!matchesScope(slot.scope, customScopeParam, context)) {
      skippedSlots.push({ slotId: slot.id, reason: 'scope_mismatch' });
      continue;
    }

    // 2. Condition gate
    if (slot.condition) {
      if (!matchesCondition(slot.condition, context)) {
        skippedSlots.push({ slotId: slot.id, reason: 'condition_failed' });
        continue;
      }
    }

    // 3. Resolve template
    const { text, unresolved } = resolveTemplate(
      slot.template,
      context,
      slot.id,
    );
    resolvedSections.push(text);
    unresolvedVariables.push(...unresolved);
    resolvedSlotCount++;
  }

  const systemPrompt = resolvedSections.join('\n\n');

  return {
    systemPrompt,
    diagnostics: {
      unresolvedVariables,
      skippedSlots,
      resolvedSlotCount,
      totalSlotCount: slots.length,
    },
  };
}

// ---------------------------------------------------------------------------
// Scope matching
// ---------------------------------------------------------------------------

/**
 * Returns true when *slotScope* is active given the current *context*.
 *
 * @param slotScope    The scope declared on the slot.
 * @param customScope  When slotScope is `"custom"`, the expected custom-scope
 *                     identifier; otherwise `undefined`.
 */
export function matchesScope(
  slotScope: PromptScope,
  customScope: string | undefined,
  context: PromptContext,
): boolean {
  switch (slotScope) {
    case 'always':
      return true;
    case 'turn':
      return context.scope === 'turn';
    case 'session_start':
      return context.isFirstTurn === true;
    case 'background_task':
      return context.scope === 'background_task';
    case 'custom':
      return (
        context.scope === 'custom' &&
        customScope !== undefined &&
        customScope === context.customScope
      );
    default:
      return false;
  }
}

// ---------------------------------------------------------------------------
// Condition matching
// ---------------------------------------------------------------------------

/**
 * Evaluates a single slot condition against the live context.
 * Returns false when the path cannot be resolved or the comparison fails.
 */
export function matchesCondition(
  condition: SlotCondition,
  context: PromptContext,
): boolean {
  const resolved = resolveVariable(condition.path, context);

  if (resolved === UNRESOLVED_SENTINEL) {
    return false;
  }

  switch (condition.type) {
    case 'eq':
      return (
        JSON.stringify(resolved) === JSON.stringify(condition.value)
      );
    case 'neq':
      return (
        JSON.stringify(resolved) !== JSON.stringify(condition.value)
      );
    case 'gte': {
      const num = Number(resolved);
      if (!Number.isFinite(num)) return false;
      return num >= Number(condition.value);
    }
    case 'lte': {
      const num = Number(resolved);
      if (!Number.isFinite(num)) return false;
      return num <= Number(condition.value);
    }
    case 'exists':
      // Path resolved successfully — existence is confirmed.
      return true;
    case 'in':
      return (
        Array.isArray(condition.value) &&
        condition.value.includes(resolved)
      );
    default:
      return false;
  }
}

// ---------------------------------------------------------------------------
// Template resolution
// ---------------------------------------------------------------------------

/** Regex matching `${path.to.variable}` placeholders. */
const TEMPLATE_VAR_RE = /\$\{([^}]+)\}/g;

/**
 * Interpolates every `${...}` placeholder in *template* against *context*.
 * Unresolved variables are replaced with the empty string and reported.
 */
export function resolveTemplate(
  template: string,
  context: PromptContext,
  slotId: string,
): { text: string; unresolved: Array<{ slotId: string; variable: string; path: string }> } {
  const unresolved: Array<{ slotId: string; variable: string; path: string }> = [];

  const text = template.replace(TEMPLATE_VAR_RE, (match, path: string) => {
    const value = resolveVariable(path, context);

    if (value === UNRESOLVED_SENTINEL) {
      unresolved.push({ slotId, variable: match, path });
      return '';
    }

    if (value === null || value === undefined) {
      return '';
    }

    if (typeof value === 'object') {
      return JSON.stringify(value);
    }

    return String(value);
  });

  return { text, unresolved };
}

// ---------------------------------------------------------------------------
// Variable resolution
// ---------------------------------------------------------------------------

/**
 * Dispatches a dot-notation variable path against the context.
 *
 * Supported prefixes:
 *   state.X.Y.Z  — walk the live state tree
 *   profile.X    — read a top-level profile field
 *   history.lastN.N — format the last N history messages
 *   memory.recent — format all memory entries
 *
 * Returns UNRESOLVED_SENTINEL when the prefix is unknown or the path
 * cannot be fully resolved.
 */
export function resolveVariable(
  fullPath: string,
  context: PromptContext,
): unknown {
  // Parse prefix (first segment before the first dot).
  const dotIdx = fullPath.indexOf('.');
  const prefix = dotIdx === -1 ? fullPath : fullPath.slice(0, dotIdx);
  const rest = dotIdx === -1 ? '' : fullPath.slice(dotIdx + 1);

  switch (prefix) {
    case 'state':
      return resolveStatePath(rest, context.state);

    case 'profile': {
      const profile = context.profile as Record<string, unknown>;
      return rest in profile ? profile[rest] : UNRESOLVED_SENTINEL;
    }

    case 'history': {
      // Expected format: history.lastN.N  (e.g. history.lastN.10)
      if (!rest.startsWith('lastN.')) return UNRESOLVED_SENTINEL;
      const countStr = rest.slice('lastN.'.length);
      const count = parseInt(countStr, 10);
      if (Number.isNaN(count)) return UNRESOLVED_SENTINEL;
      return formatHistoryMessages(context.history, count);
    }

    case 'memory': {
      if (rest === 'recent') {
        return formatMemoryEntries(context.memory);
      }
      return UNRESOLVED_SENTINEL;
    }

    default:
      return UNRESOLVED_SENTINEL;
  }
}

// ---------------------------------------------------------------------------
// State path walking
// ---------------------------------------------------------------------------

/**
 * Walks a dot-separated path through the state tree.
 * Returns UNRESOLVED_SENTINEL if any segment is missing.
 * Object/array values are returned as-is (the caller will JSON.stringify).
 */
export function resolveStatePath(
  path: string,
  state: StateTree,
): unknown {
  if (path === '') {
    // Empty path after "state." — return the whole tree.
    return state;
  }

  const segments = path.split('.');
  let current: unknown = state;

  for (const segment of segments) {
    if (current === null || current === undefined) {
      return UNRESOLVED_SENTINEL;
    }

    if (typeof current !== 'object') {
      return UNRESOLVED_SENTINEL;
    }

    if (Array.isArray(current)) {
      const idx = parseInt(segment, 10);
      if (Number.isNaN(idx) || idx < 0 || idx >= current.length) {
        return UNRESOLVED_SENTINEL;
      }
      current = current[idx];
    } else {
      const record = current as Record<string, unknown>;
      if (!(segment in record)) {
        return UNRESOLVED_SENTINEL;
      }
      current = record[segment];
    }
  }

  return current;
}

// ---------------------------------------------------------------------------
// Formatting helpers
// ---------------------------------------------------------------------------

/**
 * Formats the last *count* history messages using Chinese corner brackets.
 * Returns an empty string when there are no messages or count <= 0.
 */
export function formatHistoryMessages(
  messages: Message[],
  count: number,
): string {
  if (!messages.length || count <= 0) {
    return '';
  }

  const subset = messages.slice(-count);

  return subset
    .map((m) => `【${m.role}】: ${m.content}`)
    .join('\n');
}

/**
 * Joins memory entry texts with a horizontal-rule separator.
 * Returns an empty string when there are no entries.
 */
export function formatMemoryEntries(entries: MemoryEntry[]): string {
  if (!entries.length) {
    return '';
  }

  return entries.map((e) => e.text).join('\n---\n');
}
