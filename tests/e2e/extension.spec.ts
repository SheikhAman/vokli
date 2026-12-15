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
  await expect(popup.locator('#form-error')).toHaveText('Enter some text to save.');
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
