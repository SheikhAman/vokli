import { BADGE_ERROR_TEXT, CONTEXT_MENU_ID, CONTEXT_MENU_TITLE } from '../config/constants';
import { createChromeLocalStorage } from '../storage/key-value-storage';
import { SnippetRepository } from '../storage/snippet-repository';
import { SnippetService } from '../services/snippet-service';
import { describeError } from '../utils/errors';

const service = new SnippetService(new SnippetRepository(createChromeLocalStorage()));

chrome.runtime.onInstalled.addListener(() => {
  registerContextMenu().catch((error: unknown) => {
    console.error('VOKLI: could not register context menu', error);
  });
});

chrome.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId !== CONTEXT_MENU_ID) {
    return;
  }
  saveSelection(info.selectionText).catch((error: unknown) => {
    console.error('VOKLI: could not save selection', error);
  });
});

async function registerContextMenu(): Promise<void> {
  await removeAllContextMenus();
  chrome.contextMenus.create({
    id: CONTEXT_MENU_ID,
    title: CONTEXT_MENU_TITLE,
    contexts: ['selection'],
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

/**
 * Saves a right-click selection. There is no page UI to report to, so a failure is shown
 * as a badge on the toolbar icon; the popup clears it when opened.
 */
async function saveSelection(selectionText: string | undefined): Promise<void> {
  try {
    await service.saveSelection(selectionText);
    await chrome.action.setBadgeText({ text: '' });
  } catch (error) {
    console.error('VOKLI: save from selection failed:', describeError(error, String(error)));
    await chrome.action.setBadgeBackgroundColor({ color: '#B91C1C' });
    await chrome.action.setBadgeText({ text: BADGE_ERROR_TEXT });
  }
}
