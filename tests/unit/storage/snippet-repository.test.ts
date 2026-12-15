import { describe, expect, it } from 'vitest';
import { SNIPPET_KEY_PREFIX } from '../../../src/config/constants';
import { SnippetRepository } from '../../../src/storage/snippet-repository';
import type { Snippet } from '../../../src/types/snippet';
import { MemoryStorage } from '../../helpers/memory-storage';

const sample: Snippet = { id: 'k1', title: 'T', text: 'body', createdAt: 1, updatedAt: 2 };

describe('SnippetRepository', () => {
  it('stores each snippet under its own key', async () => {
    const storage = new MemoryStorage();
    const repository = new SnippetRepository(storage);
    await repository.put(sample);
    await repository.put({ ...sample, id: 'k2' });
    expect(storage.data.has(`${SNIPPET_KEY_PREFIX}k1`)).toBe(true);
    expect(storage.data.has(`${SNIPPET_KEY_PREFIX}k2`)).toBe(true);
  });

  it('ignores keys outside the VOKLI prefix', async () => {
    const storage = new MemoryStorage();
    storage.data.set('someone.else', { id: 'x' });
    const { snippets, unreadableCount } = await new SnippetRepository(storage).loadAll();
    expect(snippets).toEqual([]);
    expect(unreadableCount).toBe(0);
  });

  it('treats an entry whose key does not match its id as unreadable', async () => {
    const storage = new MemoryStorage();
    storage.data.set(`${SNIPPET_KEY_PREFIX}wrong`, sample);
    const result = await new SnippetRepository(storage).loadAll();
    expect(result.snippets).toEqual([]);
    expect(result.unreadableCount).toBe(1);
  });

  it('putMany writes all snippets in one call and skips empty input', async () => {
    const storage = new MemoryStorage();
    const repository = new SnippetRepository(storage);
    await repository.putMany([]);
    expect(storage.data.size).toBe(0);
    await repository.putMany([sample, { ...sample, id: 'k3' }]);
    expect((await repository.loadAll()).snippets).toHaveLength(2);
  });
});
