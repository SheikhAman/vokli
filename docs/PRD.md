# VOKLI — Product Requirements Document

Version: 0.1 (MVP)
Status: Approved for implementation (self-approved by the engineering owner)

## 1. Problem statement

People paste the same text many times a day: canned support replies, email sign-offs, shell commands, code snippets, prompts, addresses and boilerplate. Today they either retype it, keep it in a notes app and switch tabs, or install a text-expansion extension. Those extensions commonly ask for "read and change data on all websites" and often require an account or cloud sync, so a tool meant to save keystrokes also gets access to everything typed on every page.

Users need a small, local place to keep reusable text and copy it in one click, without giving any website or service access to it.

## 2. Target users

- Developers who reuse commands, code fragments and prompts.
- Support, sales and operations staff who send canned replies.
- Privacy-conscious users who will not install extensions with "all sites" access for a simple job.
- Open-source contributors looking for a readable, well-tested MV3 codebase.

## 3. Core use cases

1. Save a snippet from the toolbar popup (title optional, text required).
2. Find a snippet by typing part of its title or text.
3. Copy a snippet to the clipboard with one click, then paste it anywhere.
4. Save any selected text on any page through the right-click menu.
5. Edit or delete a snippet.
6. Back up snippets to a JSON file and restore them on another browser profile.
7. Clear all data deliberately.

## 4. MVP features

| ID  | Feature           | Expected behavior                                                                                                                                                                                                 |
| --- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | Add snippet       | Form with optional title (max 80 chars) and required text (1–10,000 chars). Empty or over-limit input shows an inline error and is not saved. Title defaults to the first 40 characters of text.                  |
| F2  | List and search   | Snippets sorted by most recently updated. Search filters case-insensitively on title and text. Empty library shows an empty state; no-match search shows a "no results" state.                                    |
| F3  | Copy              | One button copies the snippet text via the Clipboard API. Success and failure are both shown inline.                                                                                                              |
| F4  | Edit and delete   | Edit reuses the add form. Delete asks for confirmation.                                                                                                                                                           |
| F5  | Context-menu save | Right-click selected text → "Save selection to VOKLI". The background worker stores it as a new snippet. Selection length limits apply.                                                                           |
| F6  | Export / import   | Options page exports all snippets as versioned JSON. Import validates the whole file before writing; invalid files are rejected with a reason and change nothing. Import merges by new IDs (no silent overwrite). |
| F7  | Clear all         | Options page; requires a typed confirmation word.                                                                                                                                                                 |
| F8  | Persistence       | Data lives in `chrome.storage.local`. Survives popup close, browser restart and extension update.                                                                                                                 |

## 5. Non-goals

Added after v0.1 planning: optional image per snippet (512 KB limit, stored locally). Page asset download is a non-goal: it needs page access and conflicts with the no-host-access design.

- No accounts, sign-in, cloud sync or backend of any kind.
- No analytics, telemetry, crash reporting or remote configuration.
- No text expansion (typing shortcuts that replace text in pages). That requires reading keystrokes on pages and therefore broad host permissions. Out of scope for the MVP and for the foreseeable roadmap unless it can be done with `activeTab` only.
- No content script injected into web pages in the MVP.
- No encryption of data at rest beyond what the browser profile provides. Snippets are not secrets; the privacy document says so.
- No dark theme. v0.1 ships a light theme only; a theme switch is not justified for a small popup.
- No internationalization in v0.1 (English only).

## 6. Competitor analysis

Snapshot taken from Chrome Web Store listings and developer privacy policies, as searched on the date of this document. These are developers' own claims; they were not independently audited.

| Category                     | Examples                                 | Typical strengths                                     | Typical weaknesses                                          |
| ---------------------------- | ---------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------- |
| Text expanders               | SnippetSync-AI, Gbro, Smart Text Manager | Shortcut expansion everywhere                         | Require all-websites access to read and change page content |
| Local-first snippet managers | AutoFill Snippets, ShortHand             | Data kept in `chrome.storage.local`, no backend       | Some still request broad host access for insertion          |
| Minimal clippings tools      | Snippets – Clippings Tool                | Narrow permissions (storage, contextMenus, activeTab) | Limited search/export in what was reviewed                  |
| Cloud-backed managers        | SnippetHub, Sniplo                       | Sync across devices, polished UI                      | Account or cloud handling; broader data categories listed   |

Opportunities for VOKLI:

- Zero host permissions in MVP: the extension cannot read or change any website.
- Local-only with explicit, user-initiated export.
- Smallest practical feature set: save, search, copy, save-from-page, backup.
- Fully open source, MIT, with tests and a documented privacy statement that matches the code.

Reasons a user would choose VOKLI: it cannot see your browsing, it cannot send your snippets anywhere, and it does one job without asking for more permissions than that job needs.

Weaknesses VOKLI accepts: no shortcut expansion, no sync, fewer integrations than paid tools.

## 7. Technical requirements

- Manifest V3, Chrome first; written with WebExtension-compatible APIs where practical.
- Permissions: `storage` (save snippets), `contextMenus` (right-click save), `clipboardWrite` is not required because copy runs from a user click in the popup via the Clipboard API. No `host_permissions`. No `activeTab`.
- TypeScript in strict mode. Vite for bundling. No UI framework: the popup and options pages are small and are built with plain DOM APIs, so React is not justified.
- Layers: UI (popup, options) → services (business rules, validation) → storage adapter (chrome.storage) → browser APIs. Background worker only wires context menus to services.
- Untrusted input (import files, selection text, storage contents) is validated before use. All rendering uses `textContent`; no `innerHTML` with user data.
- Storage schema is versioned so later releases can migrate data.
- Testing: unit tests (Vitest) for services and validation; DOM tests for UI controllers; end-to-end tests (Playwright) that load the built extension in Chromium.
- CI on GitHub Actions: typecheck, lint, format check, tests, build.
- Performance targets: service worker does no polling and no network; no runtime dependencies; production JavaScript under 50 KB gzip total for popup and options combined.

## 8. Future roadmap

Not committed. Ordered by value to users versus risk to the privacy model.

1. Keyboard shortcut to open the popup and focus search (`commands` API, no new permissions).
2. Pinned snippets and tags for organization.
3. Optional encrypted export with a user passphrase.
4. Firefox build from the same source (WebExtension-compatible manifest).
5. Localization.
6. Text expansion only if it can be built with `activeTab` and an explicit user gesture, with a documented privacy review.

## 9. Trademark and publication conflicts

Not checked by a legal process. The name "VOKLI" was not searched against trademark registries, company registries, domain registrars or browser-store listings during this work, so no clearance is claimed. Before public store submission, the owner should run those searches and, if needed, consult counsel.
