import { describe, expect, it } from 'vitest';
import { LIMITS } from '../../../src/config/constants';
import { UserError } from '../../../src/utils/errors';
import { collectTags, normalizeTags } from '../../../src/utils/tags';

describe('normalizeTags', () => {
  it('splits comma-separated text, trims and removes empties', () => {
    expect(normalizeTags(' work , email ,, ')).toEqual(['work', 'email']);
  });

  it('removes duplicates case-insensitively and keeps the first spelling', () => {
    expect(normalizeTags('Work, work, WORK, home')).toEqual(['Work', 'home']);
  });

  it('collapses inner whitespace', () => {
    expect(normalizeTags('big   idea')).toEqual(['big idea']);
  });

  it('accepts arrays and rejects non-text entries', () => {
    expect(normalizeTags(['a', 'b'])).toEqual(['a', 'b']);
    expect(() => normalizeTags(['a', 5])).toThrow(UserError);
  });

  it('returns an empty list for missing input', () => {
    expect(normalizeTags(undefined)).toEqual([]);
    expect(normalizeTags('')).toEqual([]);
  });

  it('enforces the tag count and length limits', () => {
    expect(() => normalizeTags('a,b,c,d,e,f')).toThrow(`at most ${LIMITS.maxTags} tags`);
    expect(() => normalizeTags('x'.repeat(LIMITS.tagMaxLength + 1))).toThrow('characters or fewer');
  });
});

describe('collectTags', () => {
  it('returns distinct tags sorted alphabetically', () => {
    expect(collectTags([{ tags: ['work', 'Email'] }, { tags: ['email', 'zed'] }, {}])).toEqual([
      'Email',
      'work',
      'zed',
    ]);
  });
});
