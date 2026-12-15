import type { Snippet } from '../types/snippet';

export type SnippetKindFilter = 'all' | 'favorite' | 'text' | 'image';

export function normalizeQuery(query: string): string {
  return query.trim().toLocaleLowerCase();
}

/** Filters by tag, kind (all, favorites, text-only, or has an image) and a case-insensitive query. */
export function filterSnippets(
  snippets: readonly Snippet[],
  query: string,
  kind: SnippetKindFilter = 'all',
  tag: string | null = null,
): Snippet[] {
  const needle = normalizeQuery(query);
  const tagKey = tag?.toLocaleLowerCase() ?? null;
  return snippets.filter((snippet) => {
    if (
      tagKey !== null &&
      !(snippet.tags ?? []).some((candidate) => candidate.toLocaleLowerCase() === tagKey)
    ) {
      return false;
    }
    if (kind === 'favorite' && snippet.pinned !== true) {
      return false;
    }
    if (kind === 'image' && !snippet.image) {
      return false;
    }
    if (kind === 'text' && snippet.image) {
      return false;
    }
    if (needle === '') {
      return true;
    }
    return (
      snippet.title.toLocaleLowerCase().includes(needle) ||
      snippet.text.toLocaleLowerCase().includes(needle)
    );
  });
}
