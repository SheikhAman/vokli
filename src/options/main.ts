import { BACKUP_FILE_NAME, CONFIRM_CLEAR_WORD, LIMITS } from '../config/constants';
import { parseBackup, serializeBackup } from '../services/backup';
import { SnippetService } from '../services/snippet-service';
import { createChromeLocalStorage } from '../storage/key-value-storage';
import { SnippetRepository } from '../storage/snippet-repository';
import { getElement } from '../utils/dom';
import { describeError } from '../utils/errors';

const service = new SnippetService(new SnippetRepository(createChromeLocalStorage()));

const elements = {
  summary: getElement('summary', HTMLParagraphElement),
  status: getElement('status', HTMLParagraphElement),
  notice: getElement('notice', HTMLParagraphElement),
  exportButton: getElement('export-button', HTMLButtonElement),
  importInput: getElement('import-input', HTMLInputElement),
  clearForm: getElement('clear-form', HTMLFormElement),
  clearConfirm: getElement('clear-confirm', HTMLInputElement),
  clearButton: getElement('clear-button', HTMLButtonElement),
  version: getElement('version', HTMLSpanElement),
};

function setStatus(message: string, isError = false): void {
  elements.status.textContent = message;
  elements.status.classList.toggle('status-error', isError);
}

function setBusy(busy: boolean): void {
  elements.exportButton.disabled = busy;
  elements.importInput.disabled = busy;
  elements.clearButton.disabled = busy || elements.clearConfirm.value !== CONFIRM_CLEAR_WORD;
}

async function refreshSummary(): Promise<void> {
  try {
    const { snippets, unreadableCount } = await service.list();
    const count = snippets.length;
    elements.summary.textContent = `${count} snippet${count === 1 ? '' : 's'} saved on this device.`;
    elements.notice.hidden = unreadableCount === 0;
    elements.notice.textContent =
      unreadableCount > 0
        ? `${unreadableCount} saved entr${unreadableCount === 1 ? 'y is' : 'ies are'} unreadable and ` +
          'excluded from export. Deleting all data removes them.'
        : '';
  } catch (error) {
    elements.summary.textContent = 'Could not read saved snippets.';
    setStatus(describeError(error, 'Storage is unavailable. Reload this page.'), true);
  }
}

async function exportBackup(): Promise<void> {
  setBusy(true);
  try {
    const { snippets, unreadableCount } = await service.list();
    const json = serializeBackup(snippets, new Date());
    downloadText(json, BACKUP_FILE_NAME);
    const note = unreadableCount > 0 ? ` ${unreadableCount} unreadable entr(y/ies) skipped.` : '';
    setStatus(`Exported ${snippets.length} snippet(s).${note}`);
  } catch (error) {
    setStatus(describeError(error, 'Export failed. Try again.'), true);
  } finally {
    setBusy(false);
  }
}

function downloadText(content: string, fileName: string): void {
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

async function importBackup(file: File): Promise<void> {
  setBusy(true);
  try {
    if (file.size > LIMITS.maxBackupBytes) {
      throw new Error('This file is too large to be a VOKLI backup.');
    }
    const entries = parseBackup(await file.text());
    const count = await service.importBackup(entries);
    setStatus(count === 0 ? 'The backup contains no snippets.' : `Imported ${count} snippet(s).`);
    await refreshSummary();
  } catch (error) {
    setStatus(describeError(error, 'Import failed. Nothing was changed.'), true);
  } finally {
    elements.importInput.value = '';
    setBusy(false);
  }
}

async function clearAllData(): Promise<void> {
  setBusy(true);
  try {
    await service.clearAll();
    elements.clearConfirm.value = '';
    setStatus('All snippets were deleted.');
    await refreshSummary();
  } catch (error) {
    setStatus(describeError(error, 'Could not delete data. Try again.'), true);
  } finally {
    setBusy(false);
  }
}

function showVersion(): void {
  const { version } = chrome.runtime.getManifest();
  elements.version.textContent = `VOKLI ${version}`;
}

function init(): void {
  showVersion();
  elements.exportButton.addEventListener('click', () => void exportBackup());
  elements.importInput.addEventListener('change', () => {
    const file = elements.importInput.files?.[0];
    if (file) {
      void importBackup(file);
    }
  });
  elements.clearConfirm.addEventListener('input', () => {
    elements.clearButton.disabled = elements.clearConfirm.value !== CONFIRM_CLEAR_WORD;
  });
  elements.clearForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (elements.clearConfirm.value === CONFIRM_CLEAR_WORD) {
      void clearAllData();
    }
  });
  void refreshSummary();
}

init();
