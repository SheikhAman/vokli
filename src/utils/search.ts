import type { Snippet } from '../types/snippet';

export function normalizeQuery(query: string): string {
  return query.trim().toLocaleLowerCase();
}

export function filterSnippets(snippets: readonly Snippet[], query: string): Snippet[] {
  const needle = normalizeQuery(query);
  if (needle === '') {
    return [...snippets];
  }
  return snippets.filter(
    (snippet) =>
      snippet.title.toLocaleLowerCase().includes(needle) ||
      snippet.text.toLocaleLowerCase().includes(needle),
  );
}
