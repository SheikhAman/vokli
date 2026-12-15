import type { Snippet } from '../types/snippet';

export type SnippetKindFilter = 'all' | 'text' | 'image';

export function normalizeQuery(query: string): string {
  return query.trim().toLocaleLowerCase();
}

/** Filters by kind (all, text-only, or has an image) and then by a case-insensitive query. */
export function filterSnippets(
  snippets: readonly Snippet[],
  query: string,
  kind: SnippetKindFilter = 'all',
): Snippet[] {
  const needle = normalizeQuery(query);
  return snippets.filter((snippet) => {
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
