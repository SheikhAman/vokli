import type { Snippet } from '../types/snippet';
import { getDisplayTitle } from './validation';

export type SnippetSort = 'recent' | 'name' | 'used';

/** Pinned snippets always come first. Within each group the chosen sort applies. */
export function sortSnippets(snippets: readonly Snippet[], sort: SnippetSort): Snippet[] {
  const byRecent = (a: Snippet, b: Snippet): number => b.updatedAt - a.updatedAt;
  const byName = (a: Snippet, b: Snippet): number =>
    getDisplayTitle(a).localeCompare(getDisplayTitle(b), undefined, { sensitivity: 'base' });
  const byUsed = (a: Snippet, b: Snippet): number =>
    (b.useCount ?? 0) - (a.useCount ?? 0) || byRecent(a, b);
  const secondary = sort === 'name' ? byName : sort === 'used' ? byUsed : byRecent;

  return [...snippets].sort((a, b) => {
    const pinDifference = Number(b.pinned === true) - Number(a.pinned === true);
    return pinDifference || secondary(a, b) || byName(a, b);
  });
}
