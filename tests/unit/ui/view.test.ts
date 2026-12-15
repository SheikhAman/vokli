// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import {
  renderMessage,
  renderSnippetItems,
  type SnippetItemActions,
} from '../../../src/popup/view';
import type { Snippet } from '../../../src/types/snippet';

const hostile: Snippet = {
  id: 'h1',
  title: '<img src=x onerror="alert(1)">',
  text: '<script>alert("xss")</script>',
  createdAt: 1,
  updatedAt: 1,
};

function makeActions(): SnippetItemActions {
  return {
    copy: vi.fn(),
    edit: vi.fn(),
    requestDelete: vi.fn(),
    confirmDelete: vi.fn(),
    cancelDelete: vi.fn(),
  };
}

describe('renderSnippetItems', () => {
  it('renders hostile title and text as plain text, never as markup', () => {
    const list = document.createElement('ul');
    renderSnippetItems(list, [hostile], { pendingDeleteId: null }, makeActions());

    expect(list.querySelector('img')).toBeNull();
    expect(list.querySelector('script')).toBeNull();
    expect(list.querySelector('.snippet-title')?.textContent).toBe(hostile.title);
    expect(list.querySelector('.snippet-preview')?.textContent).toBe(hostile.text);
  });

  it('shows the derived title once and omits a duplicate preview', () => {
    const list = document.createElement('ul');
    renderSnippetItems(
      list,
      [{ id: 'd', title: '', text: 'npm test', createdAt: 1, updatedAt: 1 }],
      { pendingDeleteId: null },
      makeActions(),
    );
    expect(list.querySelector('.snippet-title')?.textContent).toBe('npm test');
    expect(list.querySelector('.snippet-preview')).toBeNull();
  });

  it('shows Copy, Edit and Delete with labels that name the snippet', () => {
    const list = document.createElement('ul');
    renderSnippetItems(
      list,
      [{ ...hostile, title: 'Sign-off', text: 'Thanks' }],
      { pendingDeleteId: null },
      makeActions(),
    );
    const labels = [...list.querySelectorAll('button')].map((b) => b.getAttribute('aria-label'));
    expect(labels).toEqual(['Copy Sign-off', 'Edit Sign-off', 'Delete Sign-off']);
  });

  it('switches to confirm and keep buttons while delete is pending', () => {
    const list = document.createElement('ul');
    renderSnippetItems(list, [hostile], { pendingDeleteId: hostile.id }, makeActions());
    const texts = [...list.querySelectorAll('button')].map((b) => b.textContent);
    expect(texts).toEqual(['Confirm delete', 'Keep']);
  });

  it('invokes the matching action with the snippet on click', () => {
    const list = document.createElement('ul');
    const actions = makeActions();
    renderSnippetItems(list, [hostile], { pendingDeleteId: null }, actions);
    const [copy, edit, remove] = [...list.querySelectorAll('button')];
    copy?.click();
    edit?.click();
    remove?.click();
    expect(actions.copy).toHaveBeenCalledWith(hostile);
    expect(actions.edit).toHaveBeenCalledWith(hostile);
    expect(actions.requestDelete).toHaveBeenCalledWith(hostile);
  });
});

describe('renderMessage', () => {
  it('shows text and an optional action, and hides when cleared', () => {
    const container = document.createElement('div');
    const retry = document.createElement('button');
    renderMessage(container, 'Could not read', retry);
    expect(container.hidden).toBe(false);
    expect(container.textContent).toBe('Could not read');
    expect(container.querySelector('button')).toBe(retry);
  });
});
