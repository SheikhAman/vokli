# Architecture

VOKLI has four layers. Dependencies point downward only.

```
UI             popup/, options/          render DOM, read input, call services
Services       services/                 business rules, validation, backup format
Storage        storage/                  one chrome.storage.local key per snippet
Browser APIs   background/, chrome.*     context menu, storage adapter, badge
```

## Components

- **`SnippetService`** (`services/snippet-service.ts`) owns all snippet rules: validation, limits (500 snippets), timestamps, IDs, and import. It depends only on a repository and a clock, so it is unit-tested without a browser.
- **`SnippetRepository`** (`storage/snippet-repository.ts`) maps snippets to storage keys (`vokli.snippet.<id>`) and checks the schema version. Each snippet is its own key, so a popup save and a background save cannot overwrite each other.
- **`KeyValueStorage`** (`storage/key-value-storage.ts`) is a three-method interface. The Chrome implementation wraps `chrome.storage.local`. Tests use an in-memory fake.
- **Backup format** (`services/backup.ts`) is a versioned JSON document. IDs are never exported; imports always receive new IDs.
- **Popup** (`popup/main.ts`, `popup/view.ts`) holds a small state object and re-renders the list from it. Storage changes from the background worker trigger a reload.
- **Background service worker** (`background/service-worker.ts`) registers the context menu and saves selections through the same service. Failures set a toolbar badge that the popup clears on open.

## Data flow: right-click save

1. User selects text and chooses _Save selection to VOKLI_.
2. Service worker receives `info.selectionText`.
3. `SnippetService.saveSelection` validates and writes one storage key.
4. `chrome.storage.onChanged` tells any open popup to reload.

## Build

Vite builds three entries: the popup, the options page, and the service worker. The root is `src/`, and `public/` (manifest and icons) is copied to the output root. `modulePreload` is disabled so no inline script is emitted, which keeps the default extension CSP satisfied.

## Why no UI framework

The popup and options pages are a single list, a form, and two panels. Plain DOM APIs with a small controller keep the bundle small and the security surface simple (`textContent` only). React would add a runtime and a rendering model without solving a problem VOKLI has.

## Why a single shared stylesheet

Both pages use the same tokens and components. One CSS file avoids duplicated styles and keeps the visual language consistent.
