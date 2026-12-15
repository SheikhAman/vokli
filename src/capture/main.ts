import { LIMITS } from '../config/constants';
import { SnippetService } from '../services/snippet-service';
import { createChromeLocalStorage } from '../storage/key-value-storage';
import { SnippetRepository } from '../storage/snippet-repository';
import { takeCapture, type PendingCapture } from '../storage/capture-store';
import { getElement } from '../utils/dom';
import { describeError } from '../utils/errors';
import { deriveTitle, getDisplayTitle } from '../utils/validation';

const service = new SnippetService(new SnippetRepository(createChromeLocalStorage()));

const elements = {
  preview: getElement('preview', HTMLDivElement),
  form: getElement('capture-form', HTMLFormElement),
  title: getElement('capture-title', HTMLInputElement),
  titleHint: getElement('title-hint', HTMLParagraphElement),
  error: getElement('capture-error', HTMLParagraphElement),
  save: getElement('capture-save', HTMLButtonElement),
  cancel: getElement('capture-cancel', HTMLButtonElement),
  unavailable: getElement('capture-unavailable', HTMLDivElement),
  unavailableText: getElement('unavailable-text', HTMLParagraphElement),
  unavailableClose: getElement('unavailable-close', HTMLButtonElement),
};

let captureId: string | null = null;
let pending: PendingCapture | null = null;

function showUnavailable(message: string): void {
  elements.form.hidden = true;
  elements.preview.hidden = true;
  elements.unavailableText.textContent = message;
  elements.unavailable.hidden = false;
}

function renderPreview(capture: Extract<PendingCapture, { text: string }>): void {
  const children: HTMLElement[] = [];
  if (capture.image) {
    const image = document.createElement('img');
    image.className = 'capture-image';
    image.alt = 'Image to save';
    image.src = capture.image;
    children.push(image);
  }
  if (capture.text) {
    const text = document.createElement('p');
    text.className = 'capture-text';
    text.textContent = capture.text;
    children.push(text);
  }
  elements.preview.replaceChildren(...children);
  elements.preview.hidden = children.length === 0;
}

function updateTitleHint(): void {
  if (!pending || 'error' in pending) {
    return;
  }
  const typed = elements.title.value.trim();
  const fallback = getDisplayTitle({ title: '', text: pending.text });
  elements.titleHint.textContent =
    typed === '' ? `Leave blank to use “${fallback}”.` : `Saved as “${typed}”.`;
}

function closeWindow(): void {
  window.close();
}

async function submit(event: SubmitEvent): Promise<void> {
  event.preventDefault();
  if (!pending || 'error' in pending) {
    return;
  }
  elements.error.hidden = true;
  elements.save.disabled = true;
  try {
    await service.add({
      title: elements.title.value,
      text: pending.text,
      ...(pending.image ? { image: pending.image } : {}),
    });
    closeWindow();
  } catch (error) {
    elements.error.textContent = describeError(error, 'Could not save. Try again.');
    elements.error.hidden = false;
    elements.save.disabled = false;
  }
}

async function init(): Promise<void> {
  captureId = new URLSearchParams(window.location.search).get('id');
  if (!captureId) {
    showUnavailable('This page needs a capture to save. Use the right-click menu on a page.');
    return;
  }
  try {
    pending = await takeCapture(captureId);
  } catch (error) {
    showUnavailable(describeError(error, 'Could not load the item to save.'));
    return;
  }
  if (!pending) {
    showUnavailable('This item was already saved or has expired.');
    return;
  }
  if ('error' in pending) {
    showUnavailable(pending.error);
    return;
  }

  renderPreview(pending);
  elements.title.maxLength = LIMITS.titleMaxLength;
  elements.title.placeholder = deriveTitle(pending.text) || 'Image';
  elements.title.addEventListener('input', updateTitleHint);
  updateTitleHint();
  elements.form.addEventListener('submit', (event) => void submit(event));
  elements.cancel.addEventListener('click', closeWindow);
  elements.title.focus();
}

elements.unavailableClose.addEventListener('click', closeWindow);
void init();
