import type { Snippet } from '../types/snippet';
import { createElement } from '../utils/dom';
import { getDisplayTitle } from '../utils/validation';

export interface SnippetItemActions {
  readonly copy: (snippet: Snippet) => void;
  readonly edit: (snippet: Snippet) => void;
  readonly requestDelete: (snippet: Snippet) => void;
  readonly confirmDelete: (snippet: Snippet) => void;
  readonly cancelDelete: () => void;
}

export interface SnippetItemState {
  readonly pendingDeleteId: string | null;
}

export function renderSnippetItems(
  list: HTMLUListElement,
  snippets: readonly Snippet[],
  state: SnippetItemState,
  actions: SnippetItemActions,
): void {
  const items = snippets.map((snippet) => createSnippetItem(snippet, state, actions));
  list.replaceChildren(...items);
}

export function renderMessage(container: HTMLElement, text: string, action?: HTMLElement): void {
  const children: (Node | string)[] = [createElement('p', { text })];
  if (action) {
    children.push(action);
  }
  container.replaceChildren(...children);
  container.hidden = false;
}

export function hideMessage(container: HTMLElement): void {
  container.replaceChildren();
  container.hidden = true;
}

function createSnippetItem(
  snippet: Snippet,
  state: SnippetItemState,
  actions: SnippetItemActions,
): HTMLLIElement {
  const title = getDisplayTitle(snippet);
  const label = title;
  const previewChildren: HTMLElement[] = [
    createElement('h2', { className: 'snippet-title', text: title }),
  ];
  if (snippet.text && snippet.text !== title) {
    previewChildren.push(createElement('p', { className: 'snippet-preview', text: snippet.text }));
  }
  const body = createElement('div', { className: 'snippet-body' }, previewChildren);
  if (snippet.image) {
    const thumbnail = createElement('img', {
      className: 'snippet-thumb',
      attributes: { src: snippet.image, alt: '' },
    });
    body.prepend(thumbnail);
  }

  const isConfirming = state.pendingDeleteId === snippet.id;
  const buttons = isConfirming
    ? [
        createActionButton('Confirm delete', 'button-danger', `Confirm delete of ${label}`, () =>
          actions.confirmDelete(snippet),
        ),
        createActionButton('Keep', 'button-ghost', `Keep ${label}`, () => actions.cancelDelete()),
      ]
    : [
        createActionButton('Copy', 'button-primary', `Copy ${label}`, () => actions.copy(snippet)),
        createActionButton('Edit', 'button-ghost', `Edit ${label}`, () => actions.edit(snippet)),
        createActionButton('Delete', 'button-ghost', `Delete ${label}`, () =>
          actions.requestDelete(snippet),
        ),
      ];

  const actionsRow = createElement('div', { className: 'snippet-actions' }, buttons);
  return createElement('li', { className: 'snippet-item' }, [body, actionsRow]);
}

function createActionButton(
  text: string,
  variant: string,
  ariaLabel: string,
  onClick: () => void,
): HTMLButtonElement {
  const button = createElement('button', {
    className: `button button-small ${variant}`,
    text,
    attributes: { type: 'button', 'aria-label': ariaLabel },
  });
  button.addEventListener('click', onClick);
  return button;
}
