import { LIMITS } from '../config/constants';
import type { BackupSnippet, Snippet, SnippetDraft } from '../types/snippet';
import { UserError } from './errors';

type Dictionary = Record<string, unknown>;

function isDictionary(value: unknown): value is Dictionary {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteTimestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

/** Trims and validates user-entered draft text. Throws UserError with a displayable message. */
export function validateDraft(input: { title?: unknown; text?: unknown }): SnippetDraft {
  const rawText = typeof input.text === 'string' ? input.text : '';
  const text = rawText.trim();
  if (text.length < LIMITS.textMinLength) {
    throw new UserError('Enter some text to save.');
  }
  if (text.length > LIMITS.textMaxLength) {
    throw new UserError(
      `Text must be ${LIMITS.textMaxLength.toLocaleString()} characters or fewer.`,
    );
  }

  const rawTitle = typeof input.title === 'string' ? input.title.trim() : '';
  if (rawTitle.length > LIMITS.titleMaxLength) {
    throw new UserError(`Title must be ${LIMITS.titleMaxLength} characters or fewer.`);
  }

  return { title: rawTitle, text };
}

/** Title shown for a snippet: the saved title, or the derived one when none was given. */
export function getDisplayTitle(snippet: { title: string; text: string }): string {
  return snippet.title || deriveTitle(snippet.text);
}

/** Title used when the user leaves the title empty: first line, shortened. */
export function deriveTitle(text: string): string {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? '';
  const collapsed = firstLine.replace(/\s+/g, ' ').trim();
  if (collapsed.length <= LIMITS.autoTitleLength) {
    return collapsed;
  }
  return `${collapsed.slice(0, LIMITS.autoTitleLength - 1).trimEnd()}…`;
}

export function isSnippet(value: unknown): value is Snippet {
  return (
    isDictionary(value) &&
    typeof value['id'] === 'string' &&
    value['id'] !== '' &&
    typeof value['title'] === 'string' &&
    typeof value['text'] === 'string' &&
    isFiniteTimestamp(value['createdAt']) &&
    isFiniteTimestamp(value['updatedAt'])
  );
}

/** Validates one snippet entry from an imported backup. Returns null when it is unusable. */
export function parseBackupSnippet(value: unknown): BackupSnippet | null {
  if (
    !isDictionary(value) ||
    typeof value['title'] !== 'string' ||
    typeof value['text'] !== 'string' ||
    !isFiniteTimestamp(value['createdAt']) ||
    !isFiniteTimestamp(value['updatedAt'])
  ) {
    return null;
  }
  const text = value['text'].trim();
  const title = value['title'].trim();
  if (text.length < LIMITS.textMinLength || text.length > LIMITS.textMaxLength) {
    return null;
  }
  if (title.length > LIMITS.titleMaxLength) {
    return null;
  }
  return {
    title,
    text,
    createdAt: value['createdAt'],
    updatedAt: value['updatedAt'],
  };
}

export function isDictionaryValue(value: unknown): value is Dictionary {
  return isDictionary(value);
}
