import { describe, expect, it } from 'vitest';
import { filterSnippets } from '../../../src/utils/search';
import type { Snippet } from '../../../src/types/snippet';

const snippets: Snippet[] = [
  { id: '1', title: 'Greeting', text: 'Hello team', createdAt: 0, updatedAt: 0 },
  { id: '2', title: 'Deploy', text: 'npm run build', createdAt: 0, updatedAt: 0 },
  { id: '3', title: 'Sign-off', text: 'Best Regards, Ana', createdAt: 0, updatedAt: 0 },
];

describe('filterSnippets', () => {
  it('returns every snippet for an empty or whitespace query', () => {
    expect(filterSnippets(snippets, '')).toHaveLength(3);
    expect(filterSnippets(snippets, '   ')).toHaveLength(3);
  });

  it('matches title and text case-insensitively', () => {
    expect(filterSnippets(snippets, 'GREET').map((s) => s.id)).toEqual(['1']);
    expect(filterSnippets(snippets, 'regards').map((s) => s.id)).toEqual(['3']);
  });

  it('treats regular expression characters as plain text', () => {
    expect(filterSnippets(snippets, '.*')).toEqual([]);
    expect(filterSnippets(snippets, '(')).toEqual([]);
  });

  it('does not mutate the input array', () => {
    const copy = [...snippets];
    filterSnippets(snippets, 'deploy');
    expect(snippets).toEqual(copy);
  });
});
