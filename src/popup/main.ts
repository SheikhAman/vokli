import { LIMITS, SNIPPET_KEY_PREFIX } from '../config/constants';
import { SnippetService, type SnippetListing } from '../services/snippet-service';
import { createChromeLocalStorage } from '../storage/key-value-storage';
import { SnippetRepository } from '../storage/snippet-repository';
import type { Snippet } from '../types/snippet';
import { createElement, getElement } from '../utils/dom';
import { createIcon } from '../utils/icons';
import { describeError } from '../utils/errors';
import { getDisplayTitle } from '../utils/validation';
import { dataUrlToPngBlob, readImageFile } from './image';
import { filterSnippets, type SnippetKindFilter } from '../utils/search';
import { hideMessage, renderEmptyState, renderMessage, renderSnippetItems } from './view';

const COPIED_FEEDBACK_MS = 1500;

const service = new SnippetService(new SnippetRepository(createChromeLocalStorage()));

const elements = {
  newButton: getElement('new-snippet', HTMLButtonElement),
  editor: getElement('editor', HTMLElement),
  editorHeading: getElement('editor-heading', HTMLHeadingElement),
  form: getElement('snippet-form', HTMLFormElement),
  titleInput: getElement('snippet-title', HTMLInputElement),
  textInput: getElement('snippet-text', HTMLTextAreaElement),
  textCounter: getElement('text-counter', HTMLParagraphElement),
  imageInput: getElement('snippet-image', HTMLInputElement),
  imagePreview: getElement('image-preview', HTMLImageElement),
  removeImageButton: getElement('remove-image', HTMLButtonElement),
  formError: getElement('form-error', HTMLParagraphElement),
  cancelButton: getElement('cancel-edit', HTMLButtonElement),
  search: getElement('search', HTMLInputElement),
  status: getElement('status', HTMLParagraphElement),
  notice: getElement('notice', HTMLParagraphElement),
  list: getElement('snippet-list', HTMLUListElement),
  stateMessage: getElement('state-message', HTMLDivElement),
};

interface PopupState {
  snippets: Snippet[];
  unreadableCount: number;
  query: string;
  kind: SnippetKindFilter;
  editingId: string | null;
  pendingDeleteId: string | null;
  loaded: boolean;
  loadError: string | null;
}

const state: PopupState = {
  snippets: [],
  unreadableCount: 0,
  query: '',
  kind: 'all',
  editingId: null,
  pendingDeleteId: null,
  loaded: false,
  loadError: null,
};

let statusTimer: number | undefined;

/** Image state for the open editor: a newly chosen image, or a request to drop the saved one. */
const imageDraft: { dataUrl: string | null; remove: boolean } = { dataUrl: null, remove: false };

async function loadSnippets(): Promise<void> {
  try {
    const listing: SnippetListing = await service.list();
    state.snippets = listing.snippets;
    state.unreadableCount = listing.unreadableCount;
    state.loadError = null;
  } catch (error) {
    state.loadError = describeError(
      error,
      'Could not read your snippets. Try again or reopen the popup.',
    );
  } finally {
    state.loaded = true;
    render();
  }
}

function render(): void {
  renderNotice();
  renderList();
}

function renderNotice(): void {
  if (state.unreadableCount > 0) {
    elements.notice.textContent = `${state.unreadableCount} saved entr${
      state.unreadableCount === 1 ? 'y is' : 'ies are'
    } unreadable and hidden. Export and clear data from Options to fix this.`;
    elements.notice.hidden = false;
  } else {
    elements.notice.textContent = '';
    elements.notice.hidden = true;
  }
}

function renderList(): void {
  if (!state.loaded) {
    elements.list.replaceChildren();
    renderMessage(elements.stateMessage, 'Loading snippets…');
    return;
  }

  if (state.loadError) {
    const retry = createElement('button', {
      className: 'button button-small',
      text: 'Try again',
      attributes: { type: 'button' },
    });
    retry.addEventListener('click', () => {
      state.loaded = false;
      render();
      void loadSnippets();
    });
    elements.list.replaceChildren();
    renderMessage(elements.stateMessage, state.loadError, retry);
    return;
  }

  if (state.snippets.length === 0) {
    elements.list.replaceChildren();
    renderEmptyState(elements.stateMessage, {
      icon: 'snippet',
      title: 'No snippets yet',
      steps: [
        'Click New snippet to type or paste text, and optionally add an image.',
        'Select text on any page, right-click, and choose “Save selection to VOKLI”.',
        'Click Copy on any snippet to put it on your clipboard.',
      ],
    });
    return;
  }

  const visible = filterSnippets(state.snippets, state.query, state.kind);
  if (visible.length === 0) {
    elements.list.replaceChildren();
    renderMessage(elements.stateMessage, emptyFilterMessage());
    return;
  }

  hideMessage(elements.stateMessage);
  renderSnippetItems(elements.list, visible, state, {
    copy: (snippet) => void copySnippet(snippet),
    edit: (snippet) => openEditor(snippet),
    requestDelete: (snippet) => {
      state.pendingDeleteId = snippet.id;
      render();
    },
    confirmDelete: (snippet) => void deleteSnippet(snippet),
    cancelDelete: () => {
      state.pendingDeleteId = null;
      render();
    },
  });
}

function emptyFilterMessage(): string {
  const query = state.query.trim();
  if (query !== '') {
    return `No ${state.kind === 'all' ? '' : `${state.kind} `}snippets match “${query}”.`;
  }
  if (state.kind === 'image') {
    return 'No image snippets yet. Right-click an image on a page and choose “Save image to VOKLI”.';
  }
  return 'No text snippets yet.';
}

function openEditor(snippet: Snippet | null): void {
  state.editingId = snippet?.id ?? null;
  elements.editorHeading.textContent = snippet ? 'Edit snippet' : 'New snippet';
  elements.titleInput.value = snippet?.title ?? '';
  elements.textInput.value = snippet?.text ?? '';
  imageDraft.dataUrl = null;
  imageDraft.remove = false;
  renderImageControls(snippet?.image ?? null);
  elements.formError.hidden = true;
  elements.formError.textContent = '';
  elements.editor.hidden = false;
  updateCounter();
  elements.textInput.focus();
}

function renderImageControls(savedImage: string | null): void {
  const shown = imageDraft.remove ? null : (imageDraft.dataUrl ?? savedImage);
  elements.imagePreview.src = shown ?? '';
  elements.imagePreview.hidden = shown === null;
  elements.removeImageButton.hidden = shown === null;
}

async function chooseImage(): Promise<void> {
  const file = elements.imageInput.files?.[0];
  elements.imageInput.value = '';
  if (!file) {
    return;
  }
  try {
    imageDraft.dataUrl = await readImageFile(file);
    imageDraft.remove = false;
    renderImageControls(state.snippets.find((s) => s.id === state.editingId)?.image ?? null);
    elements.formError.hidden = true;
  } catch (error) {
    elements.formError.textContent = describeError(error, 'Could not use this image.');
    elements.formError.hidden = false;
  }
}

function removeImage(): void {
  imageDraft.dataUrl = null;
  imageDraft.remove = true;
  renderImageControls(state.snippets.find((s) => s.id === state.editingId)?.image ?? null);
}

function closeEditor(): void {
  state.editingId = null;
  imageDraft.dataUrl = null;
  imageDraft.remove = false;
  elements.form.reset();
  elements.formError.hidden = true;
  elements.editor.hidden = true;
}

function updateCounter(): void {
  const length = elements.textInput.value.length;
  elements.textCounter.textContent = `${length.toLocaleString()} / ${LIMITS.textMaxLength.toLocaleString()}`;
}

async function submitEditor(event: SubmitEvent): Promise<void> {
  event.preventDefault();
  const input = {
    title: elements.titleInput.value,
    text: elements.textInput.value,
    image: imageDraft.dataUrl ?? undefined,
    removeImage: imageDraft.remove,
  };
  elements.formError.hidden = true;
  elements.cancelButton.disabled = true;
  elements.form.setAttribute('aria-busy', 'true');
  elements.editor.dataset['busy'] = 'true';
  try {
    if (state.editingId) {
      const updated = await service.update(state.editingId, input);
      setStatus(`Saved “${getDisplayTitle(updated)}”.`);
    } else {
      const created = await service.add(input);
      setStatus(`Added “${getDisplayTitle(created)}”.`);
    }
    closeEditor();
    await loadSnippets();
  } catch (error) {
    elements.formError.textContent = describeError(error, 'Could not save. Try again.');
    elements.formError.hidden = false;
  } finally {
    elements.cancelButton.disabled = false;
    elements.form.removeAttribute('aria-busy');
    delete elements.editor.dataset['busy'];
  }
}

async function copySnippet(snippet: Snippet): Promise<void> {
  try {
    if (snippet.image) {
      await copyImage(snippet);
    } else {
      await navigator.clipboard.writeText(snippet.text);
    }
    setStatus(`Copied “${getDisplayTitle(snippet)}”.`, COPIED_FEEDBACK_MS);
  } catch (error) {
    console.error('VOKLI: clipboard write failed', error);
    setStatus('Could not copy. Select the text in Edit and copy it manually.', 4000, true);
  }
}

async function copyImage(snippet: Snippet): Promise<void> {
  const items: Record<string, Blob> = { 'image/png': await dataUrlToPngBlob(snippet.image ?? '') };
  if (snippet.text) {
    items['text/plain'] = new Blob([snippet.text], { type: 'text/plain' });
  }
  await navigator.clipboard.write([new ClipboardItem(items)]);
}

async function deleteSnippet(snippet: Snippet): Promise<void> {
  state.pendingDeleteId = null;
  try {
    await service.remove(snippet.id);
    setStatus(`Deleted “${getDisplayTitle(snippet)}”.`);
    await loadSnippets();
  } catch (error) {
    setStatus(describeError(error, 'Could not delete. Try again.'), 4000, true);
    render();
  }
}

function setStatus(message: string, clearAfterMs = 3000, isError = false): void {
  elements.status.textContent = message;
  elements.status.classList.toggle('status-error', isError);
  window.clearTimeout(statusTimer);
  statusTimer = window.setTimeout(() => {
    elements.status.textContent = '';
    elements.status.classList.remove('status-error');
  }, clearAfterMs);
}

function clearToolbarBadge(): void {
  chrome.action.setBadgeText({ text: '' }).catch((error: unknown) => {
    console.error('VOKLI: could not clear badge', error);
  });
}

function isSnippetStorageChange(changes: Record<string, unknown>, areaName: string): boolean {
  return (
    areaName === 'local' && Object.keys(changes).some((key) => key.startsWith(SNIPPET_KEY_PREFIX))
  );
}

function init(): void {
  clearToolbarBadge();
  elements.search.parentElement?.prepend(createIcon('search', 14));

  elements.newButton.addEventListener('click', () => openEditor(null));
  elements.cancelButton.addEventListener('click', closeEditor);
  elements.form.addEventListener('submit', (event) => void submitEditor(event));
  elements.textInput.addEventListener('input', updateCounter);
  elements.textInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      elements.form.requestSubmit();
    }
  });
  elements.imageInput.addEventListener('change', () => void chooseImage());
  elements.removeImageButton.addEventListener('click', removeImage);
  for (const chip of document.querySelectorAll<HTMLButtonElement>('.chip[data-filter]')) {
    chip.addEventListener('click', () => {
      const kind = chip.dataset['filter'];
      if (kind === 'all' || kind === 'text' || kind === 'image') {
        state.kind = kind;
        for (const other of document.querySelectorAll<HTMLButtonElement>('.chip[data-filter]')) {
          other.setAttribute('aria-checked', String(other === chip));
        }
        renderList();
      }
    });
  }
  elements.search.addEventListener('input', () => {
    state.query = elements.search.value;
    renderList();
  });
  elements.form.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeEditor();
    }
  });

  // Keeps the list current when the background worker saves a selection while the popup is open.
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (isSnippetStorageChange(changes, areaName)) {
      void loadSnippets();
    }
  });

  void loadSnippets();
}

init();
