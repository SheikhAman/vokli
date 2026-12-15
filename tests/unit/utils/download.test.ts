// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import type { Snippet } from '../../../src/types/snippet';
import { buildSnippetFiles, dataUrlToBlob, sanitizeFileName } from '../../../src/utils/download';

const PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

function snippet(overrides: Partial<Snippet>): Snippet {
  return { id: '1', title: 'Note', text: 'body', createdAt: 1, updatedAt: 1, ...overrides };
}

describe('sanitizeFileName', () => {
  it('keeps ordinary names', () => {
    expect(sanitizeFileName('Weekly report')).toBe('Weekly report');
  });

  it('removes path separators and reserved characters', () => {
    expect(sanitizeFileName('../etc/passwd')).toBe('etc passwd');
    expect(sanitizeFileName('a<b>c:d"e|f?g*h')).toBe('a b c d e f g h');
    expect(sanitizeFileName('C:\\Windows\\x')).toBe('C Windows x');
  });

  it('removes control and bidirectional override characters', () => {
    expect(sanitizeFileName('invoice\u202Etxt.exe')).toBe('invoice txt.exe');
    expect(sanitizeFileName('a\u0000b\nc')).toBe('a b c');
  });

  it('strips leading and trailing dots and spaces', () => {
    expect(sanitizeFileName('  ..name..  ')).toBe('name');
  });

  it('prefixes reserved Windows device names', () => {
    expect(sanitizeFileName('con')).toBe('_con');
    expect(sanitizeFileName('LPT1')).toBe('_LPT1');
  });

  it('falls back when nothing usable remains and limits length', () => {
    expect(sanitizeFileName('...')).toBe('snippet');
    expect(sanitizeFileName('???')).toBe('snippet');
    expect(sanitizeFileName('x'.repeat(200))).toHaveLength(60);
  });
});

describe('dataUrlToBlob', () => {
  it('decodes a valid image data URL', () => {
    const blob = dataUrlToBlob(PNG_DATA_URL);
    expect(blob?.type).toBe('image/png');
    expect(blob?.size).toBeGreaterThan(0);
  });

  it('rejects other schemes and types', () => {
    expect(dataUrlToBlob('data:text/html;base64,PGI+')).toBeNull();
    expect(dataUrlToBlob('https://example.com/a.png')).toBeNull();
  });
});

describe('buildSnippetFiles', () => {
  it('builds a txt file from resolved text', () => {
    const files = buildSnippetFiles(snippet({ title: 'Greeting' }), 'Hello Ana');
    expect(files.map((file) => file.name)).toEqual(['Greeting.txt']);
    expect(files[0]?.blob.type).toBe('text/plain;charset=utf-8');
  });

  it('adds the image with an extension from its MIME type', () => {
    const files = buildSnippetFiles(snippet({ title: 'Logo', image: PNG_DATA_URL }), 'caption');
    expect(files.map((file) => file.name)).toEqual(['Logo.txt', 'Logo.png']);
  });

  it('builds only the image for an image-only snippet', () => {
    const files = buildSnippetFiles(snippet({ title: 'Logo', text: '', image: PNG_DATA_URL }), '');
    expect(files.map((file) => file.name)).toEqual(['Logo.png']);
  });

  it('returns nothing for an empty snippet', () => {
    expect(buildSnippetFiles(snippet({ text: '' }), '')).toEqual([]);
  });
});
