import { IMAGE_MIME_TYPES, LIMITS } from '../config/constants';
import type { BackupSnippet, Snippet, SnippetDraft } from '../types/snippet';
import { UserError } from './errors';
import { normalizeTags } from './tags';

type Dictionary = Record<string, unknown>;

const DATA_URL_PATTERN = new RegExp(
  `^data:(${IMAGE_MIME_TYPES.map((type) => type.replace('/', '\\/')).join('|')});base64,([A-Za-z0-9+/]+={0,2})$`,
);

function isDictionary(value: unknown): value is Dictionary {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === 'string');
}

function isFiniteTimestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

/** Returns the decoded byte size of a base64 data URL, or null when the format is not accepted. */
export function imageDataUrlSize(dataUrl: string): number | null {
  const match = DATA_URL_PATTERN.exec(dataUrl);
  const base64 = match?.[2];
  if (base64 === undefined || base64.length % 4 !== 0) {
    return null;
  }
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return (base64.length / 4) * 3 - padding;
}

/** Returns the MIME type and base64 payload of a valid image data URL, or null. */
export function parseImageDataUrl(dataUrl: string): { mime: string; base64: string } | null {
  if (imageDataUrlSize(dataUrl) === null) {
    return null;
  }
  const match = DATA_URL_PATTERN.exec(dataUrl);
  const mime = match?.[1];
  const base64 = match?.[2];
  return mime === undefined || base64 === undefined ? null : { mime, base64 };
}

function validateImage(image: unknown): string | undefined {
  if (image === undefined || image === null || image === '') {
    return undefined;
  }
  if (typeof image !== 'string') {
    throw new UserError('The selected file is not a supported image.');
  }
  const size = imageDataUrlSize(image);
  if (size === null) {
    throw new UserError('The selected file is not a supported image (PNG, JPEG, WebP or GIF).');
  }
  if (size > LIMITS.maxImageBytes) {
    throw new UserError(
      `Images must be ${Math.round(LIMITS.maxImageBytes / 1024).toLocaleString()} KB or smaller.`,
    );
  }
  return image;
}

/** Trims and validates user-entered draft fields. Throws UserError with a displayable message. */
export function validateDraft(input: {
  title?: unknown;
  text?: unknown;
  image?: unknown;
  tags?: unknown;
}): SnippetDraft {
  const rawText = typeof input.text === 'string' ? input.text : '';
  const text = rawText.trim();
  const image = validateImage(input.image);

  if (text.length === 0 && image === undefined) {
    throw new UserError('Enter some text or add an image to save.');
  }
  if (text.length > LIMITS.textMaxLength) {
    throw new UserError(
      `Text must be ${LIMITS.textMaxLength.toLocaleString()} characters or fewer.`,
    );
  }

  const rawTitle = typeof input.title === 'string' ? input.title.trim() : '';
  if (rawTitle.length > LIMITS.titleMaxLength) {
    throw new UserError(`Title must be ${LIMITS.titleMaxLength} characters or fewer.`);
  }

  const tags = normalizeTags(input.tags);
  return image === undefined
    ? { title: rawTitle, text, tags }
    : { title: rawTitle, text, image, tags };
}

/** Title shown for a snippet: the saved title, else the first line of text, else a generic label. */
export function getDisplayTitle(snippet: Pick<Snippet, 'title' | 'text'>): string {
  if (snippet.title) {
    return snippet.title;
  }
  return snippet.text ? deriveTitle(snippet.text) : 'Image';
}

/** Title derived from the first line of text: whitespace collapsed, shortened with an ellipsis. */
export function deriveTitle(text: string): string {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? '';
  const collapsed = firstLine.replace(/\s+/g, ' ').trim();
  if (collapsed.length <= LIMITS.autoTitleLength) {
    return collapsed;
  }
  return `${collapsed.slice(0, LIMITS.autoTitleLength - 1).trimEnd()}…`;
}

export function isSnippet(value: unknown): value is Snippet {
  return (
    isDictionary(value) &&
    typeof value['id'] === 'string' &&
    value['id'] !== '' &&
    typeof value['title'] === 'string' &&
    typeof value['text'] === 'string' &&
    (value['image'] === undefined || typeof value['image'] === 'string') &&
    (value['tags'] === undefined || isStringArray(value['tags'])) &&
    (value['pinned'] === undefined || typeof value['pinned'] === 'boolean') &&
    (value['useCount'] === undefined || isFiniteTimestamp(value['useCount'])) &&
    isFiniteTimestamp(value['createdAt']) &&
    isFiniteTimestamp(value['updatedAt'])
  );
}

/** Validates one snippet entry from an imported backup. Returns null when it is unusable. */
export function parseBackupSnippet(value: unknown): BackupSnippet | null {
  if (
    !isDictionary(value) ||
    typeof value['title'] !== 'string' ||
    typeof value['text'] !== 'string' ||
    !isFiniteTimestamp(value['createdAt']) ||
    !isFiniteTimestamp(value['updatedAt'])
  ) {
    return null;
  }
  const text = value['text'].trim();
  const title = value['title'].trim();
  if (text.length > LIMITS.textMaxLength || title.length > LIMITS.titleMaxLength) {
    return null;
  }

  let image: string | undefined;
  try {
    image = validateImage(value['image']);
  } catch {
    return null;
  }
  if (text.length === 0 && image === undefined) {
    return null;
  }

  let tags: string[];
  try {
    tags = normalizeTags(value['tags'] ?? []);
  } catch {
    return null;
  }

  return {
    title,
    text,
    ...(image === undefined ? {} : { image }),
    ...(tags.length > 0 ? { tags } : {}),
    ...(value['pinned'] === true ? { pinned: true } : {}),
    createdAt: value['createdAt'],
    updatedAt: value['updatedAt'],
  };
}

export function isDictionaryValue(value: unknown): value is Dictionary {
  return isDictionary(value);
}
