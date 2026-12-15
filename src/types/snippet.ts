export interface Snippet {
  readonly id: string;
  readonly title: string;
  readonly text: string;
  readonly createdAt: number;
  readonly updatedAt: number;
}

export interface SnippetDraft {
  readonly title: string;
  readonly text: string;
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
  readonly createdAt: number;
  readonly updatedAt: number;
}
