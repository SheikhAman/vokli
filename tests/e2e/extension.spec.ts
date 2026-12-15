import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import {
  createUserDataDir,
  DIST_DIR,
  launchExtension,
  openExtensionPage,
  removeUserDataDir,
  type ExtensionSession,
} from './helpers';

let userDataDir: string;
let session: ExtensionSession;

test.beforeEach(async () => {
  userDataDir = createUserDataDir();
  session = await launchExtension(userDataDir);
});

test.afterEach(async () => {
  await session.context.close();
  removeUserDataDir(userDataDir);
});

test('manifest requests only storage and contextMenus, with no host access', () => {
  const manifest = JSON.parse(readFileSync(path.join(DIST_DIR, 'manifest.json'), 'utf8')) as {
    manifest_version: number;
    permissions: string[];
    host_permissions?: string[];
  };
  expect(manifest.manifest_version).toBe(3);
  expect(manifest.permissions.sort()).toEqual(['contextMenus', 'storage']);
  expect(manifest.host_permissions).toBeUndefined();
});

test('first run shows the empty state', async () => {
  const popup = await openExtensionPage(session, 'popup/index.html');
  await expect(popup.locator('#state-message')).toContainText('No snippets yet');
  await expect(popup.locator('#snippet-list li')).toHaveCount(0);
});

test('add, search, copy, edit and delete a snippet', async () => {
  const popup = await openExtensionPage(session, 'popup/index.html');

  await session.context.grantPermissions(['clipboard-read', 'clipboard-write']);

  await popup.click('#new-snippet');
  await popup.fill('#snippet-text', 'Best regards,\nAna');
  await popup.click('#save-snippet');
  await expect(popup.locator('.snippet-title').first()).toHaveText('Best regards,');
  await expect(popup.locator('#status')).toContainText('Added');

  await popup.fill('#search', 'nomatch');
  await expect(popup.locator('#state-message')).toContainText('No snippets match');
  await popup.fill('#search', 'ANA');
  await expect(popup.locator('.snippet-item')).toHaveCount(1);
  await popup.fill('#search', '');

  await popup.click('button[aria-label="Copy Best regards,"]');
  await expect(popup.locator('#status')).toContainText('Copied');
  const clipboard = await popup.evaluate(async () => navigator.clipboard.readText());
  expect(clipboard).toBe('Best regards,\nAna');

  await popup.click('button[aria-label="Edit Best regards,"]');
  await popup.fill('#snippet-title', 'Sign-off');
  await popup.click('#save-snippet');
  await expect(popup.locator('.snippet-title').first()).toHaveText('Sign-off');

  await popup.click('button[aria-label="Delete Sign-off"]');
  await expect(popup.locator('button', { hasText: 'Confirm delete' })).toBeVisible();
  await popup.click('button:has-text("Keep")');
  await expect(popup.locator('.snippet-item')).toHaveCount(1);

  await popup.click('button[aria-label="Delete Sign-off"]');
  await popup.click('button:has-text("Confirm delete")');
  await expect(popup.locator('#state-message')).toContainText('No snippets yet');
});

test('invalid input is rejected inline and nothing is saved', async () => {
  const popup = await openExtensionPage(session, 'popup/index.html');
  await popup.click('#new-snippet');
  await popup.fill('#snippet-text', '   ');
  await popup.click('#save-snippet');
  await expect(popup.locator('#form-error')).toHaveText('Enter some text or add an image to save.');
  await popup.click('#cancel-edit');
  await expect(popup.locator('#snippet-list li')).toHaveCount(0);
});

test('snippets survive closing the popup and restarting the browser', async () => {
  const popup = await openExtensionPage(session, 'popup/index.html');
  await popup.click('#new-snippet');
  await popup.fill('#snippet-title', 'Deploy');
  await popup.fill('#snippet-text', 'npm run build');
  await popup.click('#save-snippet');
  await expect(popup.locator('.snippet-item')).toHaveCount(1);
  await popup.close();
  await session.context.close();

  session = await launchExtension(userDataDir);
  const reopened = await openExtensionPage(session, 'popup/index.html');
  await expect(reopened.locator('.snippet-title')).toHaveText('Deploy');
  await expect(reopened.locator('.snippet-preview')).toHaveText('npm run build');
});

test('options: export downloads a backup, import restores it, clear requires confirmation', async () => {
  const popup = await openExtensionPage(session, 'popup/index.html');
  await popup.click('#new-snippet');
  await popup.fill('#snippet-text', 'Portable text');
  await popup.click('#save-snippet');
  await expect(popup.locator('.snippet-item')).toHaveCount(1);
  await popup.close();

  const options = await openExtensionPage(session, 'options/index.html');
  await expect(options.locator('#summary')).toHaveText('1 snippet saved on this device.');

  const downloadPromise = options.waitForEvent('download');
  await options.click('#export-button');
  const download = await downloadPromise;
  const backupPath = await download.path();
  expect(download.suggestedFilename()).toBe('vokli-backup.json');
  const backup = JSON.parse(readFileSync(backupPath, 'utf8')) as {
    format: string;
    snippets: { text: string }[];
  };
  expect(backup.format).toBe('vokli-backup');
  expect(backup.snippets.map((s) => s.text)).toEqual(['Portable text']);

  await options.setInputFiles('#import-input', {
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"format":"nope"}'),
  });
  await expect(options.locator('#status')).toContainText('This file is not a VOKLI backup.');
  await expect(options.locator('#summary')).toHaveText('1 snippet saved on this device.');

  await options.setInputFiles('#import-input', {
    name: 'vokli-backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(backup)),
  });
  await expect(options.locator('#status')).toContainText('Imported 1 snippet(s).');
  await expect(options.locator('#summary')).toHaveText('2 snippets saved on this device.');

  await expect(options.locator('#clear-button')).toBeDisabled();
  await options.fill('#clear-confirm', 'delete');
  await expect(options.locator('#clear-button')).toBeDisabled();
  await options.fill('#clear-confirm', 'DELETE');
  await expect(options.locator('#clear-button')).toBeEnabled();
  await options.click('#clear-button');
  await expect(options.locator('#summary')).toHaveText('0 snippets saved on this device.');
});

const ONE_PIXEL_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
  'base64',
);

test('image snippets: attach, preview, copy as image, remove, and reject oversized files', async () => {
  await session.context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const popup = await openExtensionPage(session, 'popup/index.html');

  await popup.click('#new-snippet');
  await popup.setInputFiles('#snippet-image', {
    name: 'dot.png',
    mimeType: 'image/png',
    buffer: ONE_PIXEL_PNG,
  });
  await expect(popup.locator('#image-preview')).toBeVisible();
  await popup.click('#save-snippet');
  await expect(popup.locator('.snippet-thumb')).toHaveCount(1);
  await expect(popup.locator('.snippet-title').first()).toHaveText('Image');

  await popup.click('button[aria-label="Copy Image"]');
  await expect(popup.locator('#status')).toContainText('Copied');
  const copied = await popup.evaluate(async () => {
    const [item] = await navigator.clipboard.read();
    return item?.types ?? [];
  });
  expect(copied).toContain('image/png');

  await popup.click('button[aria-label="Edit Image"]');
  await popup.click('#remove-image');
  await expect(popup.locator('#image-preview')).toBeHidden();
  await popup.fill('#snippet-text', 'Now text only');
  await popup.click('#save-snippet');
  await expect(popup.locator('.snippet-thumb')).toHaveCount(0);
  await expect(popup.locator('.snippet-title').first()).toHaveText('Now text only');

  await popup.click('#new-snippet');
  await popup.setInputFiles('#snippet-image', {
    name: 'large.png',
    mimeType: 'image/png',
    buffer: Buffer.alloc(600 * 1024, 1),
  });
  await expect(popup.locator('#form-error')).toContainText('512 KB');
  await expect(popup.locator('#image-preview')).toBeHidden();
});

test('right-click capture: the dialog saves a snippet with the typed title, or a derived one when blank', async () => {
  await session.worker.evaluate(async () => {
    await chrome.storage.session.set({
      'vokli.capture.named': { text: 'Captured sentence from a page' },
      'vokli.capture.unnamed': { text: 'Second capture with no title' },
    });
  });

  const dialog = await openExtensionPage(session, 'capture/index.html?id=named');
  await expect(dialog.locator('.capture-text')).toHaveText('Captured sentence from a page');
  await dialog.fill('#capture-title', 'From the web');
  await dialog.click('#capture-save');

  const unnamed = await openExtensionPage(session, 'capture/index.html?id=unnamed');
  await expect(unnamed.locator('#title-hint')).toContainText('Second capture with no title');
  await unnamed.click('#capture-save');

  const popup = await openExtensionPage(session, 'popup/index.html');
  await expect(popup.locator('.snippet-title', { hasText: 'From the web' })).toHaveCount(1);
  await expect(
    popup.locator('.snippet-title', { hasText: 'Second capture with no title' }),
  ).toHaveCount(1);

  const spent = await openExtensionPage(session, 'capture/index.html?id=named');
  await expect(spent.locator('#capture-unavailable')).toBeVisible();
});

test('capture shows a clear message when the image could not be downloaded', async () => {
  await session.worker.evaluate(async () => {
    await chrome.storage.session.set({
      'vokli.capture.blocked': { error: 'This image cannot be downloaded from its site.' },
    });
  });
  const dialog = await openExtensionPage(session, 'capture/index.html?id=blocked');
  await expect(dialog.locator('#unavailable-text')).toContainText('cannot be downloaded');
  await expect(dialog.locator('#capture-form')).toBeHidden();
});

test('filter chips show text or image snippets only', async () => {
  const popup = await openExtensionPage(session, 'popup/index.html');
  await popup.click('#new-snippet');
  await popup.fill('#snippet-text', 'Plain text entry');
  await popup.click('#save-snippet');
  await popup.click('#new-snippet');
  await popup.setInputFiles('#snippet-image', {
    name: 'dot.png',
    mimeType: 'image/png',
    buffer: ONE_PIXEL_PNG,
  });
  await popup.fill('#snippet-text', 'Caption');
  await popup.click('#save-snippet');
  await expect(popup.locator('.snippet-item')).toHaveCount(2);

  await popup.click('.chip[data-filter="image"]');
  await expect(popup.locator('.snippet-item')).toHaveCount(1);
  await expect(popup.locator('.snippet-thumb')).toHaveCount(1);

  await popup.click('.chip[data-filter="text"]');
  await expect(popup.locator('.snippet-item')).toHaveCount(1);
  await expect(popup.locator('.snippet-thumb')).toHaveCount(0);

  await popup.click('.chip[data-filter="all"]');
  await expect(popup.locator('.snippet-item')).toHaveCount(2);
});
