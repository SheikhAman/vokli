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

describe('filterSnippets by kind', () => {
  const image = 'data:image/png;base64,iVBORw0KGgo=';
  const mixed: Snippet[] = [
    { id: 't', title: 'Text one', text: 'alpha', createdAt: 0, updatedAt: 0 },
    { id: 'i', title: 'Pic', text: '', image, createdAt: 0, updatedAt: 0 },
  ];

  it('shows text-only snippets for the text filter', () => {
    expect(filterSnippets(mixed, '', 'text').map((s) => s.id)).toEqual(['t']);
  });

  it('shows only snippets with an image for the image filter', () => {
    expect(filterSnippets(mixed, '', 'image').map((s) => s.id)).toEqual(['i']);
  });

  it('combines the kind filter with the query', () => {
    expect(filterSnippets(mixed, 'alpha', 'image')).toEqual([]);
    expect(filterSnippets(mixed, 'alpha', 'all').map((s) => s.id)).toEqual(['t']);
  });
});

describe('filterSnippets by tag', () => {
  const tagged: Snippet[] = [
    { id: 'a', title: 'A', text: 'x', tags: ['Work', 'email'], createdAt: 0, updatedAt: 0 },
    { id: 'b', title: 'B', text: 'y', tags: ['home'], createdAt: 0, updatedAt: 0 },
    { id: 'c', title: 'C', text: 'z', createdAt: 0, updatedAt: 0 },
  ];

  it('matches a tag case-insensitively', () => {
    expect(filterSnippets(tagged, '', 'all', 'work').map((s) => s.id)).toEqual(['a']);
  });

  it('combines tag, kind and query', () => {
    expect(filterSnippets(tagged, 'x', 'text', 'WORK').map((s) => s.id)).toEqual(['a']);
    expect(filterSnippets(tagged, 'y', 'text', 'work')).toEqual([]);
  });

  it('shows everything for a null tag', () => {
    expect(filterSnippets(tagged, '', 'all', null)).toHaveLength(3);
  });
});
