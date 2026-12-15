import { BACKUP_FORMAT, BACKUP_VERSION, LIMITS } from '../config/constants';
import type { BackupSnippet, Snippet } from '../types/snippet';
import { UserError } from '../utils/errors';
import { isDictionaryValue, parseBackupSnippet } from '../utils/validation';

/** Serializes snippets into the versioned backup format. Contains only snippet content and timestamps. */
export function serializeBackup(snippets: readonly Snippet[], exportedAt: Date): string {
  const payload = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: exportedAt.toISOString(),
    snippets: snippets.map<BackupSnippet>((snippet) => ({
      title: snippet.title,
      text: snippet.text,
      ...(snippet.image ? { image: snippet.image } : {}),
      ...(snippet.tags && snippet.tags.length > 0 ? { tags: snippet.tags } : {}),
      ...(snippet.pinned ? { pinned: true } : {}),
      createdAt: snippet.createdAt,
      updatedAt: snippet.updatedAt,
    })),
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Parses and validates a backup file. The whole file is checked before anything is returned,
 * so a single bad entry rejects the import and nothing is written.
 */
export function parseBackup(json: string): BackupSnippet[] {
  if (json.length > LIMITS.maxBackupBytes) {
    throw new UserError('This file is too large to be a VOKLI backup.');
  }

  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch (error) {
    throw new UserError('This file is not valid JSON, so it is not a VOKLI backup.', {
      cause: error,
    });
  }

  if (!isDictionaryValue(data) || data['format'] !== BACKUP_FORMAT) {
    throw new UserError('This file is not a VOKLI backup.');
  }
  if (data['version'] !== BACKUP_VERSION) {
    throw new UserError(`Unsupported backup version: ${String(data['version'])}.`);
  }
  if (!Array.isArray(data['snippets'])) {
    throw new UserError('The backup file has no snippet list.');
  }

  const entries: unknown[] = data['snippets'];
  const parsed: BackupSnippet[] = [];
  let invalidCount = 0;
  for (const entry of entries) {
    const snippet = parseBackupSnippet(entry);
    if (snippet) {
      parsed.push(snippet);
    } else {
      invalidCount += 1;
    }
  }

  if (invalidCount > 0) {
    throw new UserError(
      `${invalidCount} snippet(s) in this backup are invalid. Nothing was imported.`,
    );
  }
  return parsed;
}
