import type { Snippet } from '../types/snippet';
import { getDisplayTitle, parseImageDataUrl } from './validation';

const MAX_FILE_NAME_LENGTH = 60;
const FALLBACK_FILE_NAME = 'snippet';

const IMAGE_EXTENSIONS: Readonly<Record<string, string>> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

/** Device names that Windows refuses to use as file names, with or without an extension. */
const RESERVED_WINDOWS_NAMES = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;

export interface SnippetFile {
  readonly name: string;
  readonly blob: Blob;
}

/**
 * Turns a snippet title into a safe file name stem: no path separators, control or
 * bidirectional-override characters, no reserved Windows names, no leading or trailing dots.
 */
export function sanitizeFileName(title: string, fallback = FALLBACK_FILE_NAME): string {
  const cleaned = title
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f<>:"/\\|?*\u202a-\u202e\u2066-\u2069\u200b-\u200f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_FILE_NAME_LENGTH)
    .replace(/^[.\s]+|[.\s]+$/g, '');
  if (cleaned === '') {
    return fallback;
  }
  return RESERVED_WINDOWS_NAMES.test(cleaned) ? `_${cleaned}` : cleaned;
}

/** Decodes a validated image data URL into a Blob. Returns null for anything else. */
export function dataUrlToBlob(dataUrl: string): Blob | null {
  const parsed = parseImageDataUrl(dataUrl);
  if (!parsed) {
    return null;
  }
  const binary = atob(parsed.base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return new Blob([bytes], { type: parsed.mime });
}

/**
 * Builds the files to save for a snippet: a .txt file when it has text, and the image in its
 * original format when it has one. The extension comes from the validated MIME type only.
 */
export function buildSnippetFiles(snippet: Snippet, text: string): SnippetFile[] {
  const stem = sanitizeFileName(getDisplayTitle(snippet));
  const files: SnippetFile[] = [];
  if (text !== '') {
    files.push({
      name: `${stem}.txt`,
      blob: new Blob([text], { type: 'text/plain;charset=utf-8' }),
    });
  }
  if (snippet.image) {
    const blob = dataUrlToBlob(snippet.image);
    const extension = blob ? IMAGE_EXTENSIONS[blob.type] : undefined;
    if (blob && extension) {
      files.push({ name: `${stem}.${extension}`, blob });
    }
  }
  return files;
}

/** Saves a file through the browser's normal download flow. Needs no extra permission. */
export function saveFile(file: SnippetFile): void {
  const url = URL.createObjectURL(file.blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.rel = 'noopener';
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 10_000);
}
