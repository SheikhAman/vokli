import { describe, expect, it } from 'vitest';
import { LIMITS } from '../../../src/config/constants';
import { UserError } from '../../../src/utils/errors';
import { deriveTitle, parseBackupSnippet, validateDraft } from '../../../src/utils/validation';

describe('validateDraft', () => {
  it('trims text and keeps an explicit title', () => {
    expect(validateDraft({ title: '  Greeting  ', text: '  Hello there  ' })).toEqual({
      title: 'Greeting',
      text: 'Hello there',
    });
  });

  it('derives the title from the first line when title is empty', () => {
    expect(validateDraft({ title: '   ', text: 'First line\nsecond line' }).title).toBe(
      'First line',
    );
  });

  it('rejects empty and whitespace-only text', () => {
    expect(() => validateDraft({ title: 'x', text: '' })).toThrow(UserError);
    expect(() => validateDraft({ title: 'x', text: ' \n\t ' })).toThrow('Enter some text to save.');
  });

  it('rejects non-string text instead of coercing it', () => {
    expect(() => validateDraft({ text: 42 })).toThrow(UserError);
    expect(() => validateDraft({ text: { toString: () => 'x' } })).toThrow(UserError);
  });

  it('rejects text longer than the limit', () => {
    const text = 'a'.repeat(LIMITS.textMaxLength + 1);
    expect(() => validateDraft({ text })).toThrow(/10,000 characters or fewer/);
  });

  it('accepts text exactly at the limit', () => {
    const text = 'a'.repeat(LIMITS.textMaxLength);
    expect(validateDraft({ text }).text).toHaveLength(LIMITS.textMaxLength);
  });

  it('rejects titles longer than the limit', () => {
    expect(() =>
      validateDraft({ title: 't'.repeat(LIMITS.titleMaxLength + 1), text: 'x' }),
    ).toThrow(UserError);
  });

  it('ignores non-string titles and falls back to a derived title', () => {
    expect(validateDraft({ title: 123, text: 'Body' }).title).toBe('Body');
  });
});

describe('deriveTitle', () => {
  it('collapses whitespace and truncates long lines with an ellipsis', () => {
    const title = deriveTitle('word '.repeat(40));
    expect(title.length).toBeLessThanOrEqual(LIMITS.autoTitleLength);
    expect(title.endsWith('…')).toBe(true);
  });

  it('returns short first lines unchanged', () => {
    expect(deriveTitle('npm test')).toBe('npm test');
  });
});

describe('parseBackupSnippet', () => {
  const valid = { title: 'T', text: 'body', createdAt: 1, updatedAt: 2 };

  it('accepts a well-formed entry', () => {
    expect(parseBackupSnippet(valid)).toEqual(valid);
  });

  it('rejects missing or wrongly typed fields', () => {
    expect(parseBackupSnippet({ ...valid, text: undefined })).toBeNull();
    expect(parseBackupSnippet({ ...valid, createdAt: '1' })).toBeNull();
    expect(parseBackupSnippet({ ...valid, updatedAt: -1 })).toBeNull();
    expect(parseBackupSnippet({ ...valid, updatedAt: Number.NaN })).toBeNull();
    expect(parseBackupSnippet(null)).toBeNull();
    expect(parseBackupSnippet('text')).toBeNull();
  });

  it('rejects empty or oversized text', () => {
    expect(parseBackupSnippet({ ...valid, text: '   ' })).toBeNull();
    expect(parseBackupSnippet({ ...valid, text: 'x'.repeat(LIMITS.textMaxLength + 1) })).toBeNull();
  });

  it('derives a title when the stored title is blank', () => {
    expect(parseBackupSnippet({ ...valid, title: '  ' })?.title).toBe('body');
  });
});
