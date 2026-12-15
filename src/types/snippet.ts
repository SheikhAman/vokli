export interface Snippet {
  readonly id: string;
  readonly title: string;
  readonly text: string;
  /** Optional image as a base64 data URL (PNG, JPEG, WebP or GIF). */
  readonly image?: string;
  readonly createdAt: number;
  readonly updatedAt: number;
}

export interface SnippetDraft {
  readonly title: string;
  readonly text: string;
  readonly image?: string;
}

export interface BackupFile {
  readonly format: string;
  readonly version: number;
  readonly exportedAt: string;
  readonly snippets: readonly BackupSnippet[];
}

export interface BackupSnippet {
  readonly title: string;
  readonly text: string;
  readonly image?: string;
  readonly createdAt: number;
  readonly updatedAt: number;
}
