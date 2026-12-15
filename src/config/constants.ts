export const APP_NAME = 'VOKLI';

export const SNIPPET_KEY_PREFIX = 'vokli.snippet.';
export const SCHEMA_VERSION_KEY = 'vokli.schemaVersion';
export const SCHEMA_VERSION = 1;

export const CONTEXT_MENU_ID = 'vokli-save-selection';
export const CONTEXT_MENU_TITLE = 'Save selection to VOKLI';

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
  /** Decoded image size limit. chrome.storage.local defaults to 10 MB in total. */
  maxImageBytes: 512 * 1024,
} as const;

export const IMAGE_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'] as const;

export const CONFIRM_CLEAR_WORD = 'DELETE';
export const BADGE_ERROR_TEXT = '!';
