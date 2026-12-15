import { SCHEMA_VERSION, SCHEMA_VERSION_KEY, SNIPPET_KEY_PREFIX } from '../config/constants';
import type { Snippet } from '../types/snippet';
import { UserError } from '../utils/errors';
import { isSnippet } from '../utils/validation';
import type { KeyValueStorage } from './key-value-storage';

export interface LoadedSnippets {
  readonly snippets: Snippet[];
  /** Entries that exist under the snippet prefix but failed validation. */
  readonly unreadableCount: number;
}

/**
 * Persists each snippet under its own storage key. Writing one snippet never rewrites
 * the others, so separate extension contexts (popup, background) cannot overwrite each
 * other's changes.
 */
export class SnippetRepository {
  constructor(private readonly storage: KeyValueStorage) {}

  async loadAll(): Promise<LoadedSnippets> {
    const all = await this.storage.getAll();
    const snippets: Snippet[] = [];
    let unreadableCount = 0;

    for (const [key, value] of Object.entries(all)) {
      if (!key.startsWith(SNIPPET_KEY_PREFIX)) {
        continue;
      }
      if (isSnippet(value) && key === SNIPPET_KEY_PREFIX + value.id) {
        snippets.push(value);
      } else {
        unreadableCount += 1;
      }
    }

    assertSchemaSupported(all[SCHEMA_VERSION_KEY]);
    return { snippets, unreadableCount };
  }

  async put(snippet: Snippet): Promise<void> {
    await this.storage.set({
      [SCHEMA_VERSION_KEY]: SCHEMA_VERSION,
      [SNIPPET_KEY_PREFIX + snippet.id]: snippet,
    });
  }

  async putMany(snippets: readonly Snippet[]): Promise<void> {
    if (snippets.length === 0) {
      return;
    }
    const entries: Record<string, unknown> = { [SCHEMA_VERSION_KEY]: SCHEMA_VERSION };
    for (const snippet of snippets) {
      entries[SNIPPET_KEY_PREFIX + snippet.id] = snippet;
    }
    await this.storage.set(entries);
  }

  async remove(id: string): Promise<void> {
    await this.storage.remove([SNIPPET_KEY_PREFIX + id]);
  }

  async removeAll(): Promise<void> {
    const all = await this.storage.getAll();
    const keys = Object.keys(all).filter((key) => key.startsWith(SNIPPET_KEY_PREFIX));
    await this.storage.remove([...keys, SCHEMA_VERSION_KEY]);
  }
}

function assertSchemaSupported(stored: unknown): void {
  if (stored === undefined) {
    return;
  }
  if (typeof stored !== 'number' || !Number.isInteger(stored) || stored < 1) {
    throw new UserError('Stored data has an unknown format. Export or clear it from Options.');
  }
  if (stored > SCHEMA_VERSION) {
    throw new UserError('Your data was saved by a newer version of VOKLI. Update the extension.');
  }
}
