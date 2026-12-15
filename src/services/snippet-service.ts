import { LIMITS } from '../config/constants';
import type { SnippetRepository } from '../storage/snippet-repository';
import type { BackupSnippet, Snippet } from '../types/snippet';
import { UserError } from '../utils/errors';
import { createId } from '../utils/ids';
import { isSnippet, validateDraft } from '../utils/validation';

export interface SnippetListing {
  readonly snippets: Snippet[];
  readonly unreadableCount: number;
}

export interface SnippetServiceOptions {
  readonly now?: () => number;
  readonly createId?: () => string;
}

/** Business rules for snippets. Knows nothing about the DOM or chrome.* APIs. */
export class SnippetService {
  private readonly now: () => number;
  private readonly newId: () => string;

  constructor(
    private readonly repository: SnippetRepository,
    options: SnippetServiceOptions = {},
  ) {
    this.now = options.now ?? Date.now;
    this.newId = options.createId ?? createId;
  }

  async list(): Promise<SnippetListing> {
    const { snippets, unreadableCount } = await this.repository.loadAll();
    return { snippets: sortByRecentUpdate(snippets), unreadableCount };
  }

  async add(input: {
    title?: unknown;
    text?: unknown;
    image?: unknown;
    tags?: unknown;
  }): Promise<Snippet> {
    const draft = validateDraft(input);
    const { snippets } = await this.repository.loadAll();
    if (snippets.length >= LIMITS.maxSnippets) {
      throw new UserError(
        `You can save up to ${LIMITS.maxSnippets} snippets. Delete one to add another.`,
      );
    }
    const timestamp = this.now();
    const snippet: Snippet = {
      id: this.newId(),
      title: draft.title,
      text: draft.text,
      ...(draft.image ? { image: draft.image } : {}),
      ...(draft.tags.length > 0 ? { tags: draft.tags } : {}),
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    await this.persist(() => this.repository.put(snippet));
    return snippet;
  }

  /**
   * Updates a snippet. The image is kept unless `image` is supplied or `removeImage` is true.
   */
  async update(
    id: string,
    input: {
      title?: unknown;
      text?: unknown;
      image?: unknown;
      removeImage?: boolean;
      tags?: unknown;
    },
  ): Promise<Snippet> {
    const { snippets } = await this.repository.loadAll();
    const existing = snippets.find((snippet) => snippet.id === id);
    if (!existing) {
      throw new UserError('This snippet no longer exists. It may have been deleted.');
    }
    const image =
      input.removeImage === true ? undefined : (input.image ?? existing.image ?? undefined);
    const draft = validateDraft({
      title: input.title,
      text: input.text,
      image,
      tags: input.tags === undefined ? (existing.tags ?? []) : input.tags,
    });
    const updated: Snippet = {
      id: existing.id,
      title: draft.title,
      text: draft.text,
      ...(draft.image ? { image: draft.image } : {}),
      ...(draft.tags.length > 0 ? { tags: draft.tags } : {}),
      ...(existing.pinned ? { pinned: true } : {}),
      ...(existing.useCount ? { useCount: existing.useCount } : {}),
      createdAt: existing.createdAt,
      updatedAt: this.now(),
    };
    await this.persist(() => this.repository.put(updated));
    return updated;
  }

  async remove(id: string): Promise<void> {
    await this.persist(() => this.repository.remove(id));
  }

  /** Pins or unpins a snippet. Pinning does not change the last-updated time. */
  async setPinned(id: string, pinned: boolean): Promise<Snippet> {
    const existing = await this.requireSnippet(id);
    const updated: Snippet = {
      id: existing.id,
      title: existing.title,
      text: existing.text,
      ...(existing.image ? { image: existing.image } : {}),
      ...(existing.tags ? { tags: existing.tags } : {}),
      ...(pinned ? { pinned: true } : {}),
      ...(existing.useCount ? { useCount: existing.useCount } : {}),
      createdAt: existing.createdAt,
      updatedAt: existing.updatedAt,
    };
    await this.persist(() => this.repository.put(updated));
    return updated;
  }

  /** Counts a copy. Used for the "Most used" sort; does not change the last-updated time. */
  async recordCopy(id: string): Promise<void> {
    const existing = await this.requireSnippet(id);
    const updated: Snippet = { ...existing, useCount: (existing.useCount ?? 0) + 1 };
    await this.persist(() => this.repository.put(updated));
  }

  /** Puts back a snippet that was just deleted (undo). */
  async restore(snippet: Snippet): Promise<void> {
    if (!isSnippet(snippet)) {
      throw new UserError('This snippet cannot be restored.');
    }
    const { snippets } = await this.repository.loadAll();
    if (snippets.some((existing) => existing.id === snippet.id)) {
      return;
    }
    if (snippets.length >= LIMITS.maxSnippets) {
      throw new UserError(`You can save up to ${LIMITS.maxSnippets} snippets.`);
    }
    await this.persist(() => this.repository.put(snippet));
  }

  private async requireSnippet(id: string): Promise<Snippet> {
    const { snippets } = await this.repository.loadAll();
    const existing = snippets.find((snippet) => snippet.id === id);
    if (!existing) {
      throw new UserError('This snippet no longer exists. It may have been deleted.');
    }
    return existing;
  }

  /** Saves text selected on a web page. Rejects non-string or empty selections. */
  async saveSelection(selection: unknown): Promise<Snippet> {
    if (typeof selection !== 'string') {
      throw new UserError('Select some text before saving.');
    }
    return this.add({ text: selection });
  }

  /** Adds backup entries as new snippets with fresh IDs. Existing snippets are never replaced. */
  async importBackup(entries: readonly BackupSnippet[]): Promise<number> {
    if (entries.length === 0) {
      return 0;
    }
    const { snippets } = await this.repository.loadAll();
    if (snippets.length + entries.length > LIMITS.maxSnippets) {
      throw new UserError(
        `This import would exceed the ${LIMITS.maxSnippets} snippet limit. ` +
          `You have ${snippets.length} saved.`,
      );
    }
    const imported = entries.map<Snippet>((entry) => ({
      id: this.newId(),
      title: entry.title,
      text: entry.text,
      ...(entry.image ? { image: entry.image } : {}),
      ...(entry.tags && entry.tags.length > 0 ? { tags: entry.tags } : {}),
      ...(entry.pinned ? { pinned: true } : {}),
      createdAt: entry.createdAt,
      updatedAt: entry.updatedAt,
    }));
    await this.persist(() => this.repository.putMany(imported));
    return imported.length;
  }

  async clearAll(): Promise<void> {
    await this.persist(() => this.repository.removeAll());
  }

  private async persist(write: () => Promise<void>): Promise<void> {
    try {
      await write();
    } catch (error) {
      throw new UserError('Could not save to browser storage. Free up space and try again.', {
        cause: error,
      });
    }
  }
}

export function sortByRecentUpdate(snippets: readonly Snippet[]): Snippet[] {
  return [...snippets].sort((a, b) => b.updatedAt - a.updatedAt || a.title.localeCompare(b.title));
}
