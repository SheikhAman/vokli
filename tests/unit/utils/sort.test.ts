import { describe, expect, it } from 'vitest';
import type { Snippet } from '../../../src/types/snippet';
import { sortSnippets } from '../../../src/utils/sort';

const make = (id: string, extra: Partial<Snippet> = {}): Snippet => ({
  id,
  title: id,
  text: id,
  createdAt: 0,
  updatedAt: 0,
  ...extra,
});

describe('sortSnippets', () => {
  const items = [
    make('banana', { updatedAt: 3, useCount: 1 }),
    make('apple', { updatedAt: 1, useCount: 9 }),
    make('cherry', { updatedAt: 2, pinned: true }),
  ];

  it('puts pinned first, then most recent', () => {
    expect(sortSnippets(items, 'recent').map((s) => s.id)).toEqual(['cherry', 'banana', 'apple']);
  });

  it('sorts by name within pinned groups', () => {
    expect(sortSnippets(items, 'name').map((s) => s.id)).toEqual(['cherry', 'apple', 'banana']);
  });

  it('sorts by most used, with recency as the tie-breaker', () => {
    expect(sortSnippets(items, 'used').map((s) => s.id)).toEqual(['cherry', 'apple', 'banana']);
  });

  it('does not mutate the input', () => {
    const before = items.map((s) => s.id);
    sortSnippets(items, 'name');
    expect(items.map((s) => s.id)).toEqual(before);
  });
});
