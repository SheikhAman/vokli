import { describe, expect, it } from 'vitest';
import { LIMITS } from '../../../src/config/constants';
import { UserError } from '../../../src/utils/errors';
import {
  deriveTitle,
  imageDataUrlSize,
  parseBackupSnippet,
  validateDraft,
} from '../../../src/utils/validation';

describe('validateDraft', () => {
  it('trims text and keeps an explicit title', () => {
    expect(validateDraft({ title: '  Greeting  ', text: '  Hello there  ' })).toEqual({
      title: 'Greeting',
      text: 'Hello there',
      tags: [],
    });
  });

  it('keeps the title empty when none is given', () => {
    expect(validateDraft({ title: '   ', text: 'First line\nsecond line' }).title).toBe('');
  });

  it('rejects empty and whitespace-only text', () => {
    expect(() => validateDraft({ title: 'x', text: '' })).toThrow(UserError);
    expect(() => validateDraft({ title: 'x', text: ' \n\t ' })).toThrow(
      'Enter some text or add an image to save.',
    );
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

  it('ignores non-string titles', () => {
    expect(validateDraft({ title: 123, text: 'Body' }).title).toBe('');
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

  it('keeps a blank title blank', () => {
    expect(parseBackupSnippet({ ...valid, title: '  ' })?.title).toBe('');
  });
});

describe('image validation', () => {
  const pngDataUrl = 'data:image/png;base64,iVBORw0KGgo=';

  it('computes the decoded size of a base64 data URL', () => {
    expect(imageDataUrlSize(pngDataUrl)).toBe(8);
    expect(imageDataUrlSize('data:image/gif;base64,R0lGODlhAQABAA==')).toBe(10);
  });

  it('accepts supported image types and rejects others', () => {
    expect(validateDraft({ text: 'x', image: pngDataUrl }).image).toBe(pngDataUrl);
    expect(() => validateDraft({ text: 'x', image: 'data:image/svg+xml;base64,PHN2Zz4=' })).toThrow(
      'not a supported image',
    );
    expect(() => validateDraft({ text: 'x', image: 'https://example.com/a.png' })).toThrow(
      UserError,
    );
  });

  it('rejects malformed base64', () => {
    expect(imageDataUrlSize('data:image/png;base64,abc')).toBeNull();
    expect(() => validateDraft({ text: 'x', image: 'data:image/png;base64,ab"><script>' })).toThrow(
      UserError,
    );
  });

  it('rejects images over the size limit', () => {
    const big = `data:image/png;base64,${'A'.repeat(Math.ceil(LIMITS.maxImageBytes / 3) * 4 + 4)}`;
    expect(() => validateDraft({ text: 'x', image: big })).toThrow('Images must be 512 KB');
  });

  it('allows an image-only snippet and rejects an empty one', () => {
    expect(validateDraft({ image: pngDataUrl })).toEqual({
      title: '',
      text: '',
      image: pngDataUrl,
      tags: [],
    });
    expect(() => validateDraft({ text: ' ', image: '' })).toThrow(UserError);
  });
});
