import { LIMITS } from '../config/constants';
import { UserError } from './errors';

/**
 * Normalizes tag input (comma-separated text or an array): trims, collapses spaces, removes
 * empty and duplicate tags (case-insensitive, first spelling wins). Throws UserError on limits.
 */
export function normalizeTags(input: unknown): string[] {
  const raw: unknown[] = Array.isArray(input)
    ? (input as unknown[])
    : typeof input === 'string'
      ? input.split(',')
      : [];
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const entry of raw) {
    if (typeof entry !== 'string') {
      throw new UserError('Tags must be text.');
    }
    const tag = entry.replace(/\s+/g, ' ').trim();
    if (tag === '' || seen.has(tag.toLocaleLowerCase())) {
      continue;
    }
    if (tag.length > LIMITS.tagMaxLength) {
      throw new UserError(`Each tag must be ${LIMITS.tagMaxLength} characters or fewer.`);
    }
    seen.add(tag.toLocaleLowerCase());
    tags.push(tag);
  }
  if (tags.length > LIMITS.maxTags) {
    throw new UserError(`Use at most ${LIMITS.maxTags} tags per snippet.`);
  }
  return tags;
}

/** Distinct tags across snippets, sorted alphabetically (case-insensitive). */
export function collectTags(snippets: readonly { tags?: readonly string[] }[]): string[] {
  const byKey = new Map<string, string>();
  for (const snippet of snippets) {
    for (const tag of snippet.tags ?? []) {
      const key = tag.toLocaleLowerCase();
      if (!byKey.has(key)) {
        byKey.set(key, tag);
      }
    }
  }
  return [...byKey.values()].sort((a, b) => a.localeCompare(b));
}
