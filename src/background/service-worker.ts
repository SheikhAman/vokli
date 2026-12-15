import {
  CAPTURE_PAGE_PATH,
  CAPTURE_WINDOW,
  CONTEXT_MENU_ID,
  CONTEXT_MENU_TITLE,
  IMAGE_CONTEXT_MENU_ID,
  IMAGE_CONTEXT_MENU_TITLE,
  IMAGE_MIME_TYPES,
  LIMITS,
} from '../config/constants';
import { stashCapture } from '../storage/capture-store';
import { describeError } from '../utils/errors';

chrome.runtime.onInstalled.addListener(() => {
  registerContextMenus().catch((error: unknown) => {
    console.error('VOKLI: could not register context menus', error);
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === CONTEXT_MENU_ID) {
    openCaptureForText(info.selectionText).catch((error: unknown) => {
      console.error('VOKLI: could not open capture for selection', error);
    });
  } else if (info.menuItemId === IMAGE_CONTEXT_MENU_ID && info.srcUrl) {
    openCaptureForImage(info.srcUrl).catch((error: unknown) => {
      console.error('VOKLI: could not open capture for image', error, tab?.url);
    });
  }
});

async function registerContextMenus(): Promise<void> {
  await removeAllContextMenus();
  chrome.contextMenus.create({
    id: CONTEXT_MENU_ID,
    title: CONTEXT_MENU_TITLE,
    contexts: ['selection'],
  });
  chrome.contextMenus.create({
    id: IMAGE_CONTEXT_MENU_ID,
    title: IMAGE_CONTEXT_MENU_TITLE,
    contexts: ['image'],
  });
}

function removeAllContextMenus(): Promise<void> {
  return new Promise((resolve, reject) => {
    chrome.contextMenus.removeAll(() => {
      const failure = chrome.runtime.lastError;
      if (failure) {
        reject(new Error(failure.message));
      } else {
        resolve();
      }
    });
  });
}

async function openCaptureForText(selectionText: string | undefined): Promise<void> {
  const text = (selectionText ?? '').trim();
  if (text === '') {
    await openCapture({ error: 'Select some text before saving.' });
    return;
  }
  await openCapture({ text });
}

/**
 * Downloads the image in the background. This only works for images the site serves with
 * permissive CORS headers. Other images get a clear message in the dialog instead.
 */
async function openCaptureForImage(srcUrl: string): Promise<void> {
  try {
    const image = await fetchImageAsDataUrl(srcUrl);
    await openCapture({ text: '', image });
  } catch (error) {
    await openCapture({ error: describeError(error, 'This image could not be saved.') });
  }
}

async function fetchImageAsDataUrl(srcUrl: string): Promise<string> {
  const response = await fetch(srcUrl, { credentials: 'omit' }).catch(() => null);
  if (!response?.ok) {
    throw new Error(
      'This image cannot be downloaded from its site. Open it in a new tab and try again.',
    );
  }
  const blob = await response.blob();
  if (!(IMAGE_MIME_TYPES as readonly string[]).includes(blob.type)) {
    throw new Error('This file is not a PNG, JPEG, WebP or GIF image.');
  }
  if (blob.size > LIMITS.maxImageBytes) {
    throw new Error(
      `Images must be ${Math.round(LIMITS.maxImageBytes / 1024).toLocaleString()} KB or smaller.`,
    );
  }
  return blobToDataUrl(blob, blob.type);
}

async function blobToDataUrl(blob: Blob, mimeType: string): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return `data:${mimeType};base64,${btoa(binary)}`;
}

/** Opens the small capture dialog where the user can title the snippet before saving. */
async function openCapture(capture: Parameters<typeof stashCapture>[0]): Promise<void> {
  const id = await stashCapture(capture);
  await chrome.windows.create({
    url: chrome.runtime.getURL(`${CAPTURE_PAGE_PATH}?id=${encodeURIComponent(id)}`),
    type: 'popup',
    width: CAPTURE_WINDOW.width,
    height: CAPTURE_WINDOW.height,
    focused: true,
  });
}
