import { CAPTURE_KEY_PREFIX } from '../config/constants';

/** Content waiting for the capture dialog. Either a snippet candidate or an error to show. */
export type PendingCapture =
  { readonly text: string; readonly image?: string } | { readonly error: string };

/** Stores a pending capture in session storage (cleared when the browser closes) and returns its id. */
export async function stashCapture(capture: PendingCapture): Promise<string> {
  const id = crypto.randomUUID();
  await chrome.storage.session.set({ [CAPTURE_KEY_PREFIX + id]: capture });
  return id;
}

/** Reads and removes a pending capture. Returns null when the id is unknown. */
export async function takeCapture(id: string): Promise<PendingCapture | null> {
  const key = CAPTURE_KEY_PREFIX + id;
  const stored = (await chrome.storage.session.get(key))[key];
  await chrome.storage.session.remove(key);
  if (typeof stored !== 'object' || stored === null) {
    return null;
  }
  if ('error' in stored && typeof stored.error === 'string') {
    return { error: stored.error };
  }
  if ('text' in stored && typeof stored.text === 'string') {
    const image = 'image' in stored && typeof stored.image === 'string' ? stored.image : undefined;
    return image === undefined ? { text: stored.text } : { text: stored.text, image };
  }
  return null;
}
