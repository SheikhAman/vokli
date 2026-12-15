export const APP_NAME = 'VOKLI';

export const SNIPPET_KEY_PREFIX = 'vokli.snippet.';
export const SCHEMA_VERSION_KEY = 'vokli.schemaVersion';
export const SCHEMA_VERSION = 1;

export const CONTEXT_MENU_ID = 'vokli-save-selection';
export const CONTEXT_MENU_TITLE = 'Save selection to VOKLI';
export const IMAGE_CONTEXT_MENU_ID = 'vokli-save-image';
export const IMAGE_CONTEXT_MENU_TITLE = 'Save image to VOKLI';

/** Pending captures live in chrome.storage.session until the capture dialog reads them. */
export const CAPTURE_KEY_PREFIX = 'vokli.capture.';
export const CAPTURE_PAGE_PATH = 'capture/index.html';
export const CAPTURE_WINDOW = { width: 400, height: 360 } as const;

export const BACKUP_FORMAT = 'vokli-backup';
export const BACKUP_VERSION = 1;
export const BACKUP_FILE_NAME = 'vokli-backup.json';

export const LIMITS = {
  titleMaxLength: 80,
  textMinLength: 1,
  textMaxLength: 10_000,
  autoTitleLength: 40,
  maxSnippets: 500,
  maxBackupBytes: 5 * 1024 * 1024,
  maxTags: 5,
  tagMaxLength: 24,
  /** Decoded image size limit. chrome.storage.local defaults to 10 MB in total. */
  maxImageBytes: 512 * 1024,
} as const;

export const IMAGE_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'] as const;

export const CONFIRM_CLEAR_WORD = 'DELETE';
export const BADGE_ERROR_TEXT = '!';
