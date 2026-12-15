import type { Snippet } from '../types/snippet';
import { createElement } from '../utils/dom';
import { createIcon, type IconName } from '../utils/icons';
import { getDisplayTitle } from '../utils/validation';

export interface SnippetItemActions {
  readonly copy: (snippet: Snippet) => void;
  readonly togglePin: (snippet: Snippet) => void;
  readonly filterByTag: (tag: string) => void;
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

export interface EmptyStateContent {
  readonly icon: IconName;
  readonly title: string;
  readonly steps: readonly string[];
}

/** Empty library: an icon, a heading and the three ways to add a snippet. */
export function renderEmptyState(container: HTMLElement, content: EmptyStateContent): void {
  const steps = content.steps.map((step) => createElement('li', { text: step }));
  container.replaceChildren(
    createElement('div', { className: 'empty-icon' }, [createIcon(content.icon, 24)]),
    createElement('h2', { className: 'empty-title', text: content.title }),
    createElement('ol', { className: 'empty-steps' }, steps),
  );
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
  const pinButton = createElement(
    'button',
    {
      className: `pin-button${snippet.pinned ? ' is-pinned' : ''}`,
      attributes: {
        type: 'button',
        'aria-pressed': String(snippet.pinned === true),
        'aria-label': snippet.pinned ? `Unpin ${label}` : `Pin ${label}`,
        title: snippet.pinned ? 'Unpin' : 'Pin to top',
      },
    },
    [createIcon('pin', 14, snippet.pinned === true)],
  );
  pinButton.addEventListener('click', () => actions.togglePin(snippet));

  const previewChildren: HTMLElement[] = [
    createElement('div', { className: 'snippet-head' }, [
      createElement('h2', { className: 'snippet-title', text: title }),
      pinButton,
    ]),
  ];
  if (snippet.text && snippet.text !== title) {
    previewChildren.push(createElement('p', { className: 'snippet-preview', text: snippet.text }));
  }
  if (snippet.tags && snippet.tags.length > 0) {
    const tagButtons = snippet.tags.map((tag) => {
      const button = createElement('button', {
        className: 'tag',
        text: tag,
        attributes: { type: 'button', title: `Show snippets tagged ${tag}` },
      });
      button.addEventListener('click', () => actions.filterByTag(tag));
      return button;
    });
    previewChildren.push(createElement('div', { className: 'snippet-tags' }, tagButtons));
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
        createActionButton(
          'Confirm delete',
          'button-danger',
          `Confirm delete of ${label}`,
          'trash',
          () => actions.confirmDelete(snippet),
        ),
        createActionButton('Keep', 'button-ghost', `Keep ${label}`, null, () =>
          actions.cancelDelete(),
        ),
      ]
    : [
        createActionButton('Copy', 'button-primary', `Copy ${label}`, 'copy', () =>
          actions.copy(snippet),
        ),
        createActionButton('Edit', 'button-ghost', `Edit ${label}`, 'edit', () =>
          actions.edit(snippet),
        ),
        createActionButton('Delete', 'button-ghost', `Delete ${label}`, 'trash', () =>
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
  icon: IconName | null,
  onClick: () => void,
): HTMLButtonElement {
  const children: (Node | string)[] = icon ? [createIcon(icon, 14), text] : [text];
  const button = createElement(
    'button',
    {
      className: `button button-small ${variant}`,
      attributes: { type: 'button', 'aria-label': ariaLabel, title: text },
    },
    children,
  );
  button.addEventListener('click', onClick);
  return button;
}
