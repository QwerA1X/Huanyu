// ============================================================================
// Lu_One AI Interaction Framework — Core Type Definitions (Phase 1A)
// Domain-agnostic. Zero wuxia/game-specific fields. Self-contained, zero imports.
// ============================================================================

// #region Schema System

/** Leaf value in a state tree: scalar, array, or nested object of the same shape. */
export type StateValue =
  | string
  | number
  | boolean
  | null
  | StateValue[]
  | { [key: string]: StateValue };

/** Top-level state container: each key maps to a StateValue. */
export type StateTree = Record<string, StateValue>;

/** Primitive schema types recognised by the validation engine. */
export type SchemaType =
  | "string"
  | "integer"
  | "number"
  | "boolean"
  | "object"
  | "array";

/** UI control type used by the rendering layer when displaying a field. */
export type WidgetType =
  | "text"
  | "number"
  | "bar"
  | "select"
  | "textarea"
  | "list"
  | "object"
  | "hidden";

/** Built-in format validators that can be attached to a field definition. */
export type FormatValidator =
  | "integer"
  | "positive"
  | "non-empty-string";

/** Per-field UI hints consumed by the frontend renderer. */
export interface UIFieldConfig {
  label?: string;
  widget?: WidgetType;
  icon?: string;
  panel?: boolean;
  tab?: string;
  order?: number;
}

/** Numeric clamping calibration: bound a value between min/max or against another field. */
export interface ClampCalibration {
  min?: number;
  max?: number;
  /** If set, uses the value of the referenced field as the dynamic bound. */
  maxField?: string;
}

/** Synchronisation calibration: mirror this field's value to a source field. */
export interface SyncCalibration {
  sourceField: string;
}

/** Container for one or more calibration rules on a field. */
export interface CalibrateConfig {
  clamp?: ClampCalibration;
  sync?: SyncCalibration;
}

/** Single node in a state schema tree — describes the shape and constraints of one field. */
export interface FieldDefinition {
  type: SchemaType;
  /** Nested child fields (when type is "object"). */
  properties?: Record<string, FieldDefinition>;
  /** Element schema (when type is "array"). */
  items?: FieldDefinition;
  /** List of property names that must be present (when type is "object"). */
  required?: string[];
  /** Allowed values for enum-style fields. */
  enum?: unknown[];
  minimum?: number;
  maximum?: number;
  /** Default value applied on initialisation when the key is absent. */
  default?: unknown;
  /** Human-readable description of the field's purpose. */
  description?: string;
  /** Whether the AI is allowed to write to this field (defaults to false). */
  writable?: boolean;
  /** Frontend rendering hints. */
  ui?: UIFieldConfig;
  /** Auto-calibration rules executed after state mutation. */
  calibrate?: CalibrateConfig;
  /** Format validation hint applied during command validation. */
  format?: FormatValidator;
  /** When true the field's value is archived into memory on change. */
  memoryArchive?: boolean;
}

/** Alias — a single schema node. */
export type SchemaNode = FieldDefinition;

/** Top-level schema definition: maps root keys to their field definitions. */
export type StateSchema = Record<string, FieldDefinition>;

// #endregion

// #region Profile Types

/** Granularity at which a prompt slot is injected into the system prompt. */
export type PromptScope =
  | "always"
  | "turn"
  | "session_start"
  | "background_task"
  | "custom";

/** Conditional gate evaluated against the live state before injecting a prompt slot. */
export interface SlotCondition {
  type: "eq" | "neq" | "gte" | "lte" | "exists" | "in";
  /** Dot-notation path into the state tree (e.g. "stats.level"). */
  path: string;
  value?: unknown;
}

/** A single templated prompt fragment with an optional condition and slot metadata. */
export interface PromptSlot {
  id: string;
  label: string;
  scope: PromptScope;
  /** Order amongst slots sharing the same scope (lower numbers injected first). */
  position: number;
  /** Template string; may contain `{{path.to.field}}` variable placeholders. */
  template: string;
  condition?: SlotCondition;
  /** Indicates whether this slot originates from the profile or a module. */
  source: "profile" | "module";
}

/** High-level output format that the parser expects from the AI response. */
export type ParserType =
  | "tag-protocol"
  | "json-structured"
  | "markdown-blocks"
  | "passthrough";

/** Fallback parser used when the primary parser fails or repair is needed. */
export type FallbackParserType = "json-structured" | "passthrough";

/** Configuration for the response parser pipeline. */
export interface ParserConfig {
  parser: ParserType;
  /** Tag name mappings for tag-protocol parser (e.g. { body: "BODY", cmd: "CMD" }). */
  tags?: Record<string, string>;
  fallbackParser?: FallbackParserType;
  /** Whether to attempt automatic repair of malformed output before falling back. */
  repairEnabled: boolean;
}

/** Limits for the in-memory memory ring-buffer. */
export interface MemoryConfig {
  maxRecentEntries: number;
}

/** Post-processing hook triggered after command execution (e.g. auto-calibration). */
export interface PostHookConfig {
  type: "auto-calibration";
}

/** Top-level layout mode sent to the frontend shell. */
export type LayoutMode = "game" | "chat" | "minimal";

/** Frontend shell UI configuration bundled with the profile. */
export interface UIConfig {
  layout: LayoutMode;
  theme: string;
  panels: {
    left: string[];
    right: string[];
  };
  mobileMenu: string[];
}

/** Root descriptor for an AI interaction profile — the "character sheet" of the framework. */
export interface InteractionProfile {
  id: string;
  name: string;
  description: string;
  version: string;
  /** State schema defining every field the AI can read/write. */
  schema: StateSchema;
  promptSlots: PromptSlot[];
  /** Evaluation priority order for scopes (first match wins). */
  promptScopeOrder: PromptScope[];
  parser: ParserConfig;
  /** IDs of companion modules loaded alongside this profile. */
  modules: string[];
  memory: MemoryConfig;
  postHooks: PostHookConfig[];
  ui: UIConfig;
}

// #endregion

// #region Command Types

/** Atomic mutation operation the AI can request on the state tree. */
export type CommandAction = "set" | "add" | "push" | "delete" | "sub";

/** A single parsed command extracted from an AI response. */
export interface Command {
  action: CommandAction;
  /** Dot-notation path into the state tree. */
  key: string;
  value: unknown;
}

// #endregion

// #region Validation & Results

/** Enumeration of all validation error codes. */
export type ValidationErrorCode =
  | "type_mismatch"
  | "missing_required"
  | "minimum_violation"
  | "maximum_violation"
  | "enum_violation"
  | "format_violation"
  | "path_not_found"
  | "not_writable"
  | "invalid_action"
  | "unknown_error";

/** Describes a single validation failure at a specific path. */
export interface ValidationError {
  /** Dot-notation path into the state tree. */
  path: string;
  message: string;
  code: ValidationErrorCode;
}

/** Result of validating a command batch against the profile schema. */
export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}

/** Extended validation result that separates errors from non-blocking warnings. */
export interface SchemaValidationDiagnostic {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationError[];
}

/** The resolved FieldDefinition node at a given state path, plus parent context. */
export interface ResolvedSchemaPath {
  node: FieldDefinition;
  /** Dot-notation path of the parent object (empty string for root keys). */
  parentPath: string;
  fieldName: string;
}

/** Result of executing a single command against the live session state. */
export interface ExecutionResult {
  success: boolean;
  path: string;
  action: CommandAction;
  previousValue: unknown;
  newValue: unknown;
  /** Populated only when success is false. */
  error?: string;
}

// #endregion

// #region Turn & Diagnostics

/** A non-fatal diagnostic warning generated during a turn. */
export interface DiagnosticWarning {
  code: string;
  message: string;
  detail?: unknown;
}

/** A raw command fragment that was parsed but intentionally not applied. */
export interface SkippedCommand {
  raw: string;
  reason: string;
}

/** Per-turn diagnostic metadata collected during parsing and execution. */
export interface TurnDiagnostics {
  warnings: DiagnosticWarning[];
  skippedCommands: SkippedCommand[];
  parserFallbackUsed: boolean;
  repairApplied: boolean;
}

/** Aggregate result of processing one complete AI interaction turn. */
export interface TurnResult {
  /** Final body text rendered to the user. */
  bodyText: string;
  /** Unmodified raw text from the AI before parsing. */
  rawResponseText: string;
  /** Full state tree snapshot after all commands have been applied. */
  state: StateTree;
  commandsApplied: number;
  commandsSkipped: number;
  /** Text that was archived into session memory this turn, or null. */
  memoryTextExtracted: string | null;
  historyLength: number;
  sessionSaved: boolean;
  diagnostics: TurnDiagnostics;
  /** Unix-epoch milliseconds at which the turn completed. */
  timestamp: number;
}

// #endregion

// #region Message, Memory, Session

/** A single chat message in the conversation history. */
export interface Message {
  role: "system" | "user" | "assistant";
  content: string;
  /** Optional raw content before transformation. */
  rawContent?: string;
  timestamp?: number;
}

/** A single archived memory entry extracted from a turn. */
export interface MemoryEntry {
  text: string;
  timestamp: number;
}

/** Top-level session object persisted across restarts. */
export interface Session {
  id: string;
  profileId: string;
  state: StateTree;
  history: Message[];
  memory: MemoryEntry[];
  createdAt: number;
  updatedAt: number;
}

// #endregion

// #region Hook Result

/** Result emitted by a post-processing hook (e.g. auto-calibration corrections). */
export interface HookResult {
  type: string;
  corrections: Array<{
    path: string;
    from: unknown;
    to: unknown;
    reason: string;
  }>;
}

// #endregion

// #region Prompt Context & Result

/** Context fed into the prompt assembler when building the system prompt for a turn. */
export interface PromptContext {
  scope: PromptScope;
  customScope?: string;
  state: StateTree;
  profile: {
    id: string;
    name: string;
    version: string;
    description?: string;
  };
  history: Message[];
  memory: MemoryEntry[];
  isFirstTurn: boolean;
}

/** Diagnostic metadata returned by the prompt assembler after slot resolution. */
export interface PromptAssemblerResult {
  systemPrompt: string;
  diagnostics: {
    unresolvedVariables: Array<{ slotId: string; variable: string; path: string }>;
    skippedSlots: Array<{ slotId: string; reason: string }>;
    resolvedSlotCount: number;
    totalSlotCount: number;
  };
}

/** Output of the response parser: separates body, commands, memory, and thinking. */
export interface ParseResult {
  body: string;
  commands: Command[];
  memory: string;
  thinking?: string;
  rawText: string;
  diagnostics: TurnDiagnostics;
}

// #endregion

// #region Transport Interfaces

/** Abstract AI completion client — the framework calls this to get a raw response. */
export interface AICompletionClient {
  completeChat(messages: Message[], config?: AIConfig): Promise<string>;
}

/** Model inference parameters passed through to the completion client. */
export interface AIConfig {
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

/** Abstract persistence layer contract used by the session store. */
export interface FrameworkDB {
  save(key: string, value: unknown): Promise<void>;
  load<T>(key: string): Promise<T | null>;
  delete(key: string): Promise<void>;
  /** List keys under a given prefix, returning key and update timestamp. */
  list(prefix: string): Promise<Array<{ key: string; updatedAt: number }>>;
}

// #endregion
