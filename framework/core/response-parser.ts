// ============================================================================
// Lu_One AI Interaction Framework — Config-Driven Response Parser (Phase 1A)
// Tag-protocol, JSON-structured, markdown-blocks, and passthrough parsers
// with optional JSON repair and fallback chain.
// ============================================================================

import type {
  ParserConfig,
  ParseResult,
  Command,
  TurnDiagnostics,
  SkippedCommand,
  DiagnosticWarning,
} from './profile-schema';

import { parseJsonWithRepair } from '../../utils/jsonRepair';

// ============================================================================
// Helpers
// ============================================================================

/** Replace full-width angle bracket variants with standard ASCII brackets. */
function normalizeAngleBrackets(text: string): string {
  return text
    .replace(/＜/g, '<') // ＜ fullwidth less-than
    .replace(/〈/g, '<') // 〈 left angle bracket
    .replace(/《/g, '<') // 《 left double angle bracket
    .replace(/＞/g, '>') // ＞ fullwidth greater-than
    .replace(/〉/g, '>') // 〉 right angle bracket
    .replace(/》/g, '>'); // 》 right double angle bracket
}

/** Escape regex-special characters so tag name literals work in patterns. */
function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Returns true when the value is null, undefined, or a whitespace-only string. */
function isEmpty(value: string | null | undefined): boolean {
  return value === null || value === undefined || value.trim() === '';
}

/** Create a zeroed diagnostics object for parser result initialisation. */
function createEmptyDiagnostics(): TurnDiagnostics {
  return {
    warnings: [],
    skippedCommands: [],
    parserFallbackUsed: false,
    repairApplied: false,
  };
}

/** Check whether an unknown value conforms to the Command interface. */
function isValidCommand(obj: unknown): obj is Command {
  if (obj === null || typeof obj !== 'object') return false;
  const o = obj as Record<string, unknown>;
  return (
    'action' in o &&
    typeof o.action === 'string' &&
    'key' in o &&
    typeof o.key === 'string' &&
    'value' in o
  );
}

// ============================================================================
// Tag Content Extraction
// ============================================================================

/**
 * Extract content between a matching pair of XML-style tags.
 * The match is case-insensitive and returns the trimmed inner content,
 * or null when the tag pair is absent.
 */
export function extractTagContent(rawText: string, tagName: string): string | null {
  const escaped = escapeRegex(tagName);
  const regex = new RegExp(`<${escaped}>([\\s\\S]*?)</${escaped}>`, 'i');
  const match = rawText.match(regex);
  if (match && match[1] !== undefined) {
    return match[1].trim();
  }
  return null;
}

// ============================================================================
// Command Extraction
// ============================================================================

/**
 * Parse command objects from raw text.
 *
 * Strategy (tried in order):
 * 1. Direct `JSON.parse` — handles arrays and single objects.
 * 2. JSON repair via `repairAndParse` (when enabled).
 * 3. Line-by-line extraction as last resort.
 *
 * Invalid elements inside a successfully-parsed array are silently dropped.
 * Only line-by-line mode records skipped entries.
 */
export function parseCommandsFromText(
  commandsText: string,
  repairEnabled: boolean,
): { commands: Command[]; skipped: SkippedCommand[]; repairApplied: boolean } {
  // --- Strategy 1: direct JSON.parse ---
  try {
    const parsed: unknown = JSON.parse(commandsText);
    const commands: Command[] = [];

    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (isValidCommand(item)) {
          commands.push(item);
        }
      }
    } else if (isValidCommand(parsed)) {
      commands.push(parsed);
    }

    return { commands, skipped: [], repairApplied: false };
  } catch {
    // Direct parse failed — continue to next strategy.
  }

  // --- Strategy 2: JSON repair ---
  if (repairEnabled) {
    const repairResult = parseJsonWithRepair<unknown[]>(commandsText);
    if (repairResult.value !== null && Array.isArray(repairResult.value)) {
      const commands: Command[] = [];
      for (const item of repairResult.value) {
        if (isValidCommand(item)) {
          commands.push(item);
        }
      }
      return { commands, skipped: [], repairApplied: repairResult.usedRepair };
    }
  }

  // --- Strategy 3: line-by-line ---
  const commands: Command[] = [];
  const skipped: SkippedCommand[] = [];
  const lines = commandsText.split('\n');

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === '') continue;

    try {
      const obj: unknown = JSON.parse(trimmed);
      if (isValidCommand(obj)) {
        commands.push(obj);
      } else {
        skipped.push({ raw: trimmed, reason: 'malformed_json' });
      }
    } catch {
      skipped.push({ raw: trimmed, reason: 'malformed_json' });
    }
  }

  return { commands, skipped, repairApplied: false };
}

// ============================================================================
// Tag Protocol Parser
// ============================================================================

/**
 * Parse a tag-protocol AI response.
 *
 * The `tags` parameter maps semantic role names (body, commands, memory,
 * thinking) to the custom tag names configured in the profile.  Full-width
 * angle-bracket variants are normalised before extraction.
 *
 * Example tags: { body: "正文", commands: "命令", memory: "短期记忆" }
 */
export function parseTagProtocol(
  rawText: string,
  tags: Record<string, string> | undefined,
  repairEnabled: boolean,
): ParseResult {
  const normalized = normalizeAngleBrackets(rawText);
  const diagnostics = createEmptyDiagnostics();
  const effectiveTags = tags ?? {};
  const tagContent: Record<string, string> = {};

  // Extract every configured tag.
  for (const [role, tagName] of Object.entries(effectiveTags)) {
    const content = extractTagContent(normalized, tagName);
    if (content !== null) {
      tagContent[role] = content;
    }
  }

  const body = tagContent['body'] ?? '';
  const memory = tagContent['memory'] ?? '';
  const thinking: string | undefined = tagContent['thinking'] ?? undefined;
  const commandsText = tagContent['commands'] ?? '';

  let commands: Command[] = [];
  let skipped: SkippedCommand[] = [];
  let repairApplied = false;

  if (!isEmpty(commandsText)) {
    const result = parseCommandsFromText(commandsText, repairEnabled);
    commands = result.commands;
    skipped = result.skipped;
    repairApplied = result.repairApplied;
  }

  diagnostics.skippedCommands = skipped;
  diagnostics.repairApplied = repairApplied;

  return {
    body,
    commands,
    memory,
    thinking,
    rawText: '', // caller (parseResponse) will overwrite with the original rawText
    diagnostics,
  };
}

// ============================================================================
// JSON-Structured Parser
// ============================================================================

/**
 * Parse a JSON-structured AI response.
 *
 * The response is expected to be a single JSON object with optional
 * fields: body (string), commands (array), memory (string), thinking (string).
 */
export function parseJsonStructured(rawText: string): ParseResult {
  const diagnostics = createEmptyDiagnostics();

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch (e) {
    diagnostics.warnings.push({
      code: 'json_parse_failed',
      message: `Failed to parse JSON-structured response: ${e instanceof Error ? e.message : String(e)}`,
    });
    return {
      body: '',
      commands: [],
      memory: '',
      rawText,
      diagnostics,
    };
  }

  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    diagnostics.warnings.push({
      code: 'json_not_object',
      message: 'JSON-structured response must be a non-null object',
    });
    return {
      body: '',
      commands: [],
      memory: '',
      rawText,
      diagnostics,
    };
  }

  const obj = parsed as Record<string, unknown>;

  const body: string = typeof obj.body === 'string' ? obj.body : '';
  const memory: string = typeof obj.memory === 'string' ? obj.memory : '';
  const thinking: string | undefined =
    typeof obj.thinking === 'string' ? obj.thinking : undefined;

  let commands: Command[] = [];

  if (Array.isArray(obj.commands)) {
    const cmdResult = parseCommandsFromText(JSON.stringify(obj.commands), false);
    commands = cmdResult.commands;
    diagnostics.skippedCommands = cmdResult.skipped;
  }

  return {
    body,
    commands,
    memory,
    thinking,
    rawText,
    diagnostics,
  };
}

// ============================================================================
// Markdown-Blocks Parser
// ============================================================================

/**
 * Parse a markdown response containing fenced JSON code blocks.
 *
 * All ```json ... ``` fenced blocks are extracted and parsed.  Array
 * blocks become commands; object blocks contribute commands, memory,
 * and body fields.  Text outside code blocks becomes the body.
 */
export function parseMarkdownBlocks(rawText: string): ParseResult {
  const diagnostics = createEmptyDiagnostics();

  // Collect all fenced JSON blocks.
  const fenceRegex = /```(?:json)?\s*([\s\S]*?)```/gi;
  const jsonBlocks: string[] = [];
  let match: RegExpExecArray | null;

  while ((match = fenceRegex.exec(rawText)) !== null) {
    if (match[1]) {
      jsonBlocks.push(match[1].trim());
    }
  }

  // Strip code blocks from body text.
  let body = rawText.replace(/```(?:json)?\s*[\s\S]*?```/gi, '').trim();

  let commands: Command[] = [];
  let memory = '';

  for (const block of jsonBlocks) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(block);
    } catch {
      diagnostics.warnings.push({
        code: 'block_json_parse_failed',
        message: 'Failed to parse JSON from a markdown code block',
      });
      continue;
    }

    if (Array.isArray(parsed)) {
      // Direct array of commands.
      const cmdResult = parseCommandsFromText(JSON.stringify(parsed), false);
      commands = commands.concat(cmdResult.commands);
      for (const s of cmdResult.skipped) {
        diagnostics.skippedCommands.push(s);
      }
    } else if (parsed !== null && typeof parsed === 'object') {
      const obj = parsed as Record<string, unknown>;

      // Commands field.
      if (Array.isArray(obj.commands)) {
        const cmdResult = parseCommandsFromText(JSON.stringify(obj.commands), false);
        commands = commands.concat(cmdResult.commands);
        for (const s of cmdResult.skipped) {
          diagnostics.skippedCommands.push(s);
        }
      }

      // Memory field — last non-empty value wins.
      if (typeof obj.memory === 'string' && obj.memory.trim() !== '') {
        memory = obj.memory;
      }

      // Body field — only used when no body text was found outside blocks.
      if (body === '' && typeof obj.body === 'string') {
        body = obj.body;
      }
    }
  }

  return {
    body,
    commands,
    memory,
    rawText,
    diagnostics,
  };
}

// ============================================================================
// Passthrough Parser
// ============================================================================

/**
 * Pass the entire AI response through as body text with no processing.
 */
export function parsePassthrough(rawText: string): ParseResult {
  return {
    body: rawText,
    commands: [],
    memory: '',
    rawText,
    diagnostics: createEmptyDiagnostics(),
  };
}

// ============================================================================
// Fallback Parser
// ============================================================================

/**
 * Apply a fallback parser when the primary parser produced an empty body.
 *
 * If the fallback also produces nothing, the ultimate fallback is to
 * serve the raw text as the body.
 */
export function applyFallbackParser(
  rawText: string,
  fallbackType: 'json-structured' | 'passthrough',
  repairEnabled: boolean,
): ParseResult {
  let result: ParseResult;

  if (fallbackType === 'json-structured') {
    result = parseJsonStructured(rawText);

    // Ultimate fallback: if still empty, return raw text as body.
    if (isEmpty(result.body) && result.commands.length === 0 && isEmpty(result.memory)) {
      return {
        body: rawText,
        commands: [],
        memory: '',
        rawText,
        diagnostics: {
          ...result.diagnostics,
          parserFallbackUsed: true,
        },
      };
    }
  } else {
    // passthrough — guaranteed to produce a non-empty body.
    result = parsePassthrough(rawText);
  }

  result.diagnostics.parserFallbackUsed = true;
  return result;
}

// ============================================================================
// Main Entry Point
// ============================================================================

/**
 * Parse an AI response according to the configured parser pipeline.
 *
 * Dispatches to the primary parser specified in `config.parser`, then
 * applies a fallback parser when the primary result has an empty body
 * and `config.fallbackParser` is set.
 *
 * `rawText` is always preserved in the returned ParseResult.  Invalid
 * commands are skipped individually — this function never throws.
 */
export function parseResponse(rawText: string, config: ParserConfig): ParseResult {
  // Normalise line endings.
  const normalized = rawText.replace(/\r\n/g, '\n');

  // Dispatch to the primary parser.
  let result: ParseResult;

  switch (config.parser) {
    case 'tag-protocol':
      result = parseTagProtocol(normalized, config.tags, config.repairEnabled);
      break;
    case 'json-structured':
      result = parseJsonStructured(normalized);
      break;
    case 'markdown-blocks':
      result = parseMarkdownBlocks(normalized);
      break;
    case 'passthrough':
      result = parsePassthrough(normalized);
      break;
  }

  // Always stamp the original raw text.
  result.rawText = rawText;

  // Apply fallback parser when the primary produced an empty body.
  if (isEmpty(result.body) && config.fallbackParser) {
    const fallbackResult = applyFallbackParser(
      normalized,
      config.fallbackParser,
      config.repairEnabled,
    );

    return {
      body: fallbackResult.body,
      commands: fallbackResult.commands,
      memory: fallbackResult.memory,
      thinking: fallbackResult.thinking,
      rawText,
      diagnostics: {
        warnings: [
          ...result.diagnostics.warnings,
          ...fallbackResult.diagnostics.warnings,
        ],
        skippedCommands: [
          ...result.diagnostics.skippedCommands,
          ...fallbackResult.diagnostics.skippedCommands,
        ],
        parserFallbackUsed: true,
        repairApplied:
          result.diagnostics.repairApplied ||
          fallbackResult.diagnostics.repairApplied,
      },
    };
  }

  return result;
}
