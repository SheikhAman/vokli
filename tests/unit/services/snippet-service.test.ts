import { describe, expect, it, beforeEach } from 'vitest';
import { LIMITS, SCHEMA_VERSION_KEY, SNIPPET_KEY_PREFIX } from '../../../src/config/constants';
import { SnippetService } from '../../../src/services/snippet-service';
import { SnippetRepository } from '../../../src/storage/snippet-repository';
import { UserError } from '../../../src/utils/errors';
import { MemoryStorage } from '../../helpers/memory-storage';

describe('SnippetService', () => {
  let storage: MemoryStorage;
  let clock: number;
  let counter: number;
  let service: SnippetService;

  beforeEach(() => {
    storage = new MemoryStorage();
    clock = 1_000;
    counter = 0;
    service = new SnippetService(new SnippetRepository(storage), {
      now: () => clock,
      createId: () => `id-${String(++counter)}`,
    });
  });

  it('adds a snippet with timestamps and a derived title', async () => {
    const added = await service.add({ text: 'npm test' });
    expect(added).toEqual({
      id: 'id-1',
      title: '',
      text: 'npm test',
      createdAt: 1_000,
      updatedAt: 1_000,
    });
    expect(storage.data.get(SCHEMA_VERSION_KEY)).toBe(1);
  });

  it('lists snippets most recently updated first', async () => {
    await service.add({ title: 'old', text: 'a' });
    clock = 2_000;
    await service.add({ title: 'new', text: 'b' });
    const { snippets } = await service.list();
    expect(snippets.map((s) => s.title)).toEqual(['new', 'old']);
  });

  it('updates text and title, bumping updatedAt but keeping createdAt', async () => {
    const created = await service.add({ title: 'A', text: 'one' });
    clock = 5_000;
    const updated = await service.update(created.id, { title: 'B', text: 'two' });
    expect(updated).toMatchObject({ title: 'B', text: 'two', createdAt: 1_000, updatedAt: 5_000 });
  });

  it('reports a missing snippet on update instead of creating one', async () => {
    await expect(service.update('nope', { text: 'x' })).rejects.toThrow(
      'This snippet no longer exists.',
    );
    expect((await service.list()).snippets).toHaveLength(0);
  });

  it('removes a single snippet and leaves others untouched', async () => {
    const first = await service.add({ text: 'first' });
    await service.add({ text: 'second' });
    await service.remove(first.id);
    const { snippets } = await service.list();
    expect(snippets.map((s) => s.text)).toEqual(['second']);
  });

  it('rejects invalid input without writing anything', async () => {
    await expect(service.add({ text: '   ' })).rejects.toThrow(UserError);
    expect(storage.data.size).toBe(0);
  });

  it('saves a selection and rejects non-string selections', async () => {
    const saved = await service.saveSelection('selected words');
    expect(saved.text).toBe('selected words');
    await expect(service.saveSelection(undefined)).rejects.toThrow('Select some text');
    await expect(service.saveSelection(null)).rejects.toThrow(UserError);
  });

  it('enforces the snippet limit', async () => {
    for (let i = 0; i < LIMITS.maxSnippets; i++) {
      await service.add({ text: `s${String(i)}` });
    }
    await expect(service.add({ text: 'one too many' })).rejects.toThrow(
      `up to ${LIMITS.maxSnippets} snippets`,
    );
  });

  it('imports backup entries as new snippets and never overwrites existing ones', async () => {
    const existing = await service.add({ title: 'keep', text: 'original' });
    const count = await service.importBackup([
      { title: 'keep', text: 'imported copy', createdAt: 1, updatedAt: 1 },
    ]);
    expect(count).toBe(1);
    const { snippets } = await service.list();
    expect(snippets.map((s) => s.id).sort()).toEqual([existing.id, 'id-2'].sort());
    expect(snippets.find((s) => s.id === existing.id)?.text).toBe('original');
  });

  it('refuses an import that would exceed the limit', async () => {
    const entries = Array.from({ length: LIMITS.maxSnippets + 1 }, (_, i) => ({
      title: `t${String(i)}`,
      text: 'x',
      createdAt: 1,
      updatedAt: 1,
    }));
    await expect(service.importBackup(entries)).rejects.toThrow('would exceed');
    expect(storage.data.size).toBe(0);
  });

  it('clears all snippets and the schema marker', async () => {
    await service.add({ text: 'a' });
    await service.add({ text: 'b' });
    await service.clearAll();
    expect([...storage.data.keys()].filter((k) => k.startsWith(SNIPPET_KEY_PREFIX))).toEqual([]);
    expect(storage.data.has(SCHEMA_VERSION_KEY)).toBe(false);
  });

  it('turns storage write failures into a user-facing error', async () => {
    storage.failWrites = true;
    const error: unknown = await service.add({ text: 'x' }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(UserError);
    expect((error as UserError).message).toBe(
      'Could not save to browser storage. Free up space and try again.',
    );
  });

  it('counts unreadable entries and hides them from the list', async () => {
    await service.add({ title: 'good', text: 'fine' });
    storage.data.set(`${SNIPPET_KEY_PREFIX}broken`, { id: 'other', title: 1 });
    const listing = await service.list();
    expect(listing.snippets.map((s) => s.title)).toEqual(['good']);
    expect(listing.unreadableCount).toBe(1);
  });

  it('refuses data written by a newer schema version', async () => {
    storage.data.set(SCHEMA_VERSION_KEY, 99);
    await expect(service.list()).rejects.toThrow('newer version of VOKLI');
  });

  it('refuses a corrupted schema marker', async () => {
    storage.data.set(SCHEMA_VERSION_KEY, 'one');
    await expect(service.list()).rejects.toThrow('unknown format');
  });
});

describe('SnippetService images', () => {
  const png = 'data:image/png;base64,iVBORw0KGgo=';

  it('stores an image-only snippet and keeps the image on text edits', async () => {
    const storage = new MemoryStorage();
    const service = new SnippetService(new SnippetRepository(storage), {
      now: () => 1,
      createId: () => 'img-1',
    });
    const added = await service.add({ image: png });
    expect(added.image).toBe(png);

    const edited = await service.update('img-1', { text: 'caption' });
    expect(edited.image).toBe(png);
    expect(edited.text).toBe('caption');
  });

  it('removes the image only when asked, and then requires text', async () => {
    const service = new SnippetService(new SnippetRepository(new MemoryStorage()), {
      createId: () => 'img-2',
    });
    await service.add({ text: 'base', image: 'data:image/gif;base64,R0lGODlhAQABAA==' });
    const cleared = await service.update('img-2', { text: 'base', removeImage: true });
    expect(cleared).not.toHaveProperty('image');
    await expect(service.update('img-2', { text: '', removeImage: true })).rejects.toThrow(
      'Enter some text or add an image',
    );
  });
});

describe('SnippetService pin, tags, copy count and undo', () => {
  function build(): { service: SnippetService; storage: MemoryStorage } {
    const storage = new MemoryStorage();
    let counter = 0;
    const service = new SnippetService(new SnippetRepository(storage), {
      now: () => 100,
      createId: () => `n-${String(++counter)}`,
    });
    return { service, storage };
  }

  it('stores normalized tags and keeps them when other fields change', async () => {
    const { service } = build();
    const added = await service.add({ text: 'body', tags: 'Work, email, work' });
    expect(added.tags).toEqual(['Work', 'email']);
    const edited = await service.update(added.id, { text: 'new body' });
    expect(edited.tags).toEqual(['Work', 'email']);
    const cleared = await service.update(added.id, { text: 'new body', tags: '' });
    expect(cleared).not.toHaveProperty('tags');
  });

  it('rejects too many tags', async () => {
    const { service } = build();
    await expect(service.add({ text: 'x', tags: 'a,b,c,d,e,f' })).rejects.toThrow('at most 5 tags');
  });

  it('pins and unpins without changing updatedAt', async () => {
    const { service } = build();
    const added = await service.add({ text: 'x' });
    const pinned = await service.setPinned(added.id, true);
    expect(pinned.pinned).toBe(true);
    expect(pinned.updatedAt).toBe(added.updatedAt);
    const unpinned = await service.setPinned(added.id, false);
    expect(unpinned).not.toHaveProperty('pinned');
  });

  it('keeps pin and copy count through edits', async () => {
    const { service } = build();
    const added = await service.add({ text: 'x' });
    await service.setPinned(added.id, true);
    await service.recordCopy(added.id);
    await service.recordCopy(added.id);
    const edited = await service.update(added.id, { text: 'y' });
    expect(edited.pinned).toBe(true);
    expect(edited.useCount).toBe(2);
  });

  it('reports missing snippets for pin and copy count', async () => {
    const { service } = build();
    await expect(service.setPinned('nope', true)).rejects.toThrow('no longer exists');
    await expect(service.recordCopy('nope')).rejects.toThrow('no longer exists');
  });

  it('restores a deleted snippet and ignores restoring one that already exists', async () => {
    const { service } = build();
    const added = await service.add({ title: 'Keep', text: 'body' });
    await service.remove(added.id);
    expect((await service.list()).snippets).toHaveLength(0);
    await service.restore(added);
    await service.restore(added);
    expect((await service.list()).snippets).toEqual([added]);
  });

  it('refuses to restore a malformed object', async () => {
    const { service } = build();
    await expect(service.restore({ id: '' } as never)).rejects.toThrow('cannot be restored');
  });

  it('round-trips tags and pinned through a backup import', async () => {
    const { service } = build();
    const count = await service.importBackup([
      { title: 'T', text: 'b', tags: ['a'], pinned: true, createdAt: 1, updatedAt: 1 },
    ]);
    expect(count).toBe(1);
    const [snippet] = (await service.list()).snippets;
    expect(snippet?.tags).toEqual(['a']);
    expect(snippet?.pinned).toBe(true);
  });
});
