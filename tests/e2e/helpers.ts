import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { chromium, type BrowserContext, type Page, type Worker } from '@playwright/test';

export const DIST_DIR = path.resolve('dist');

export interface ExtensionSession {
  readonly context: BrowserContext;
  readonly extensionId: string;
  readonly worker: Worker;
  readonly userDataDir: string;
}

/** Optional Chromium binary override (CHROME_PATH). Undefined uses the Playwright-managed browser. */
export function chromeExecutable(): string | undefined {
  const override = process.env['CHROME_PATH'];
  return override && override.length > 0 ? override : undefined;
}

export function createUserDataDir(): string {
  return mkdtempSync(path.join(tmpdir(), 'vokli-e2e-'));
}

export function removeUserDataDir(dir: string): void {
  rmSync(dir, { recursive: true, force: true });
}

/** Launches Chromium with the built extension loaded. Reuse userDataDir to simulate a restart. */
export async function launchExtension(userDataDir: string): Promise<ExtensionSession> {
  const executable = chromeExecutable();
  const context = await chromium.launchPersistentContext(userDataDir, {
    // The 'chromium' channel runs full Chromium in headless mode; the default headless shell cannot load extensions.
    channel: 'chromium',
    headless: true,
    ...(executable ? { executablePath: executable } : {}),
    args: [
      `--disable-extensions-except=${DIST_DIR}`,
      `--load-extension=${DIST_DIR}`,
      '--no-first-run',
      '--no-default-browser-check',
    ],
  });
  const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
  const extensionId = new URL(worker.url()).host;
  return { context, extensionId, worker, userDataDir };
}

export async function openExtensionPage(
  session: ExtensionSession,
  pagePath: string,
): Promise<Page> {
  const page = await session.context.newPage();
  await page.goto(`chrome-extension://${session.extensionId}/${pagePath}`);
  return page;
}
