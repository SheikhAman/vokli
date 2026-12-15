import { describe, expect, it } from 'vitest';
import { LIMITS } from '../../../src/config/constants';
import { parseBackup, serializeBackup } from '../../../src/services/backup';
import type { Snippet } from '../../../src/types/snippet';
import { UserError } from '../../../src/utils/errors';

const snippet: Snippet = {
  id: 'abc',
  title: 'Sign-off',
  text: 'Thanks,\nAna',
  createdAt: 1000,
  updatedAt: 2000,
};

describe('serializeBackup / parseBackup', () => {
  it('round-trips snippet content without ids', () => {
    const json = serializeBackup([snippet], new Date('2026-01-01T00:00:00Z'));
    const parsed = JSON.parse(json) as { snippets: Record<string, unknown>[] };
    expect(parsed.snippets[0]).not.toHaveProperty('id');

    expect(parseBackup(json)).toEqual([
      { title: 'Sign-off', text: 'Thanks,\nAna', createdAt: 1000, updatedAt: 2000 },
    ]);
  });

  it('accepts an empty backup', () => {
    const json = serializeBackup([], new Date());
    expect(parseBackup(json)).toEqual([]);
  });

  it('rejects invalid JSON', () => {
    expect(() => parseBackup('{not json')).toThrow(UserError);
  });

  it('rejects files that are not VOKLI backups', () => {
    expect(() => parseBackup('{"snippets":[]}')).toThrow('This file is not a VOKLI backup.');
    expect(() => parseBackup('null')).toThrow(UserError);
    expect(() => parseBackup('[]')).toThrow(UserError);
  });

  it('rejects unsupported backup versions', () => {
    const json = JSON.stringify({ format: 'vokli-backup', version: 99, snippets: [] });
    expect(() => parseBackup(json)).toThrow('Unsupported backup version: 99.');
  });

  it('rejects a backup without a snippet list', () => {
    const json = JSON.stringify({ format: 'vokli-backup', version: 1 });
    expect(() => parseBackup(json)).toThrow('The backup file has no snippet list.');
  });

  it('rejects the whole file when any entry is invalid', () => {
    const json = JSON.stringify({
      format: 'vokli-backup',
      version: 1,
      snippets: [
        { title: 'ok', text: 'fine', createdAt: 1, updatedAt: 1 },
        { title: 'bad', text: '', createdAt: 1, updatedAt: 1 },
      ],
    });
    expect(() => parseBackup(json)).toThrow(
      '1 snippet(s) in this backup are invalid. Nothing was imported.',
    );
  });

  it('rejects oversized input before parsing', () => {
    const json = ' '.repeat(LIMITS.maxBackupBytes + 1);
    expect(() => parseBackup(json)).toThrow('too large');
  });
});
