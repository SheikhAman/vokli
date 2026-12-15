import type { Snippet } from '../types/snippet';
import { buildSnippetFiles } from '../utils/download';
import { getDisplayTitle } from '../utils/validation';

export type ShareOutcome = 'shared' | 'cancelled' | 'unsupported';

/**
 * Hands a snippet to the system share sheet (Web Share API). Nothing is sent by VOKLI itself:
 * the operating system shows its own picker and the user chooses where the content goes.
 * Returns "unsupported" when the browser has no share sheet, so the caller can fall back.
 */
export async function shareSnippet(snippet: Snippet, text: string): Promise<ShareOutcome> {
  if (typeof navigator.share !== 'function') {
    return 'unsupported';
  }
  const data: ShareData = { title: getDisplayTitle(snippet) };
  if (text !== '') {
    data.text = text;
  }
  const imageFiles = buildSnippetFiles(snippet, '').map(
    (file) => new File([file.blob], file.name, { type: file.blob.type }),
  );
  if (
    imageFiles.length > 0 &&
    navigator.canShare(data) &&
    navigator.canShare({ files: imageFiles })
  ) {
    data.files = imageFiles;
  }
  if (data.text === undefined && data.files === undefined) {
    return 'unsupported';
  }
  try {
    await navigator.share(data);
    return 'shared';
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return 'cancelled';
    }
    throw error;
  }
}
