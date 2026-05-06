// ============================================================================
// Lu_One AI Interaction Framework — Session Lifecycle (Phase 1A)
// Create, save, and load sessions using an injected FrameworkDB interface.
// Domain-agnostic. No React, no DOM, no wuxia-specific logic.
// ============================================================================

import type {
  InteractionProfile, Session, StateTree, Message, MemoryEntry, FrameworkDB
} from '../core/profile-schema';
import { initDefaults } from '../core/schema-engine';

// ============================================================================
// Helpers
// ============================================================================

/** Generate a unique session identifier. */
function generateSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Fallback for environments without crypto.randomUUID
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

// ============================================================================
// Public API
// ============================================================================

/**
 * Create a new Session for the given InteractionProfile.
 *
 * Generates a unique session ID, initialises the state tree from the profile's
 * schema via `initDefaults`, and returns a Session object with empty history,
 * memory, and current timestamps.
 */
export function createSession(profile: InteractionProfile): Session {
  const sessionId = generateSessionId();
  const initialState: StateTree = initDefaults(profile.schema);

  return {
    id: sessionId,
    profileId: profile.id,
    state: initialState,
    history: [],
    memory: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

/**
 * Persist a Session via the injected FrameworkDB.
 *
 * Updates `session.updatedAt` before saving. The storage key follows the
 * pattern `"session:" + session.id`.
 *
 * Returns the session ID on success. Throws on persistence failure so the
 * orchestrator can catch and handle the error.
 */
export async function saveSession(
  session: Session,
  db: FrameworkDB,
): Promise<string> {
  try {
    session.updatedAt = Date.now();
    const key = 'session:' + session.id;
    await db.save(key, session);
    return session.id;
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : String(error);
    throw new Error(
      `Failed to save session "${session.id}": ${message}`,
    );
  }
}

/**
 * List all persisted sessions from the injected FrameworkDB.
 *
 * Returns an array of { key, updatedAt } sorted by updatedAt descending.
 */
export async function listSessions(
  db: FrameworkDB,
): Promise<Array<{ key: string; updatedAt: number }>> {
  return db.list('session:');
}

/**
 * Load a persisted Session by ID from the injected FrameworkDB.
 *
 * Uses the storage key pattern `"session:" + id`. Returns the deserialised
 * Session object, or `null` if no record exists for the given ID.
 *
 * Throws on read failure (distinct from "not found").
 */
export async function loadSession(
  id: string,
  db: FrameworkDB,
): Promise<Session | null> {
  try {
    const key = 'session:' + id;
    const data = await db.load<Session>(key);
    return data;
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : String(error);
    throw new Error(
      `Failed to load session "${id}": ${message}`,
    );
  }
}
