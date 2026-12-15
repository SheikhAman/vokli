# VOKLI

**Simple. Useful. Open Source.**

VOKLI is a lightweight browser extension for saving and copying reusable text: canned replies, sign-offs, shell commands, code fragments, and prompts. Everything stays on your device.

VOKLI is built with TypeScript and Manifest V3. It requests only the `storage` and `contextMenus` permissions, has no host permissions, makes no network requests, and contains no analytics.

> **Status:** 0.2.0 pre-release. Tested with automated unit and end-to-end tests in Chromium. Not yet published to any browser store.

## Features

- **Save snippets** from the toolbar popup, with an optional title.
- **Tabs and search:** All, Favorites, Text and Images tabs with counts. Search titles and text instantly, case-insensitively, and filter by tag.
- **Copy** any snippet to the clipboard with one click.
- **Placeholders:** `{{date}}`, `{{time}}`, `{{datetime}}`, `{{weekday}}` and `{{year}}` fill in automatically. Any other `{{name}}` asks you for a value before copying.
- **Favorites and tags:** star a snippet to keep it on top and in the Favorites tab. Add up to five tags per snippet. Sort by Recent, A–Z or Most used.
- **Share:** send a snippet to the system share sheet where your browser supports it. Otherwise VOKLI copies it.
- **Save as file:** download a snippet as a `.txt` file, plus its image in the original format. No download permission is needed, and file names are sanitized.
- **Undo** a delete for eight seconds.
- **Keyboard shortcut:** Alt+Shift+V opens VOKLI. Change it at `chrome://extensions/shortcuts`.
- **Dark theme** follows your system setting.
- **Images:** attach a PNG, JPEG, WebP or GIF (512 KB max) to a snippet. Copy it back as an image.
- **Edit and delete** snippets. Deletion asks for confirmation.
- **Save from any page:** select text, right-click, choose _Save selection to VOKLI_, and optionally name it in the Save dialog. Right-click an image and choose _Save image to VOKLI_ (works when the site allows cross-origin access to the image).
- **Back up and restore:** export all snippets to JSON, import them again later. Imports are validated in full before anything is written.
- **Delete all data** from Options with a typed confirmation.

## Screenshots

| Snippet list                                                        | Adding a snippet                                       | Options                                             |
| ------------------------------------------------------------------- | ------------------------------------------------------ | --------------------------------------------------- |
| ![Snippet list in the VOKLI popup](docs/screenshots/popup-list.png) | ![New snippet form](docs/screenshots/popup-editor.png) | ![VOKLI options page](docs/screenshots/options.png) |

Screenshots were captured from the built extension running in headless Chromium.

## Installation

### From a release ZIP

1. Download `vokli-<version>.zip` from the project's Releases page (once published).
2. Unzip it to a folder you will keep. Chrome loads the extension from that folder.
3. Open `chrome://extensions`, turn on **Developer mode**, and choose **Load unpacked**.
4. Select the unzipped folder.

### From source

Requires Node.js 20 or later and npm.

```bash
git clone https://github.com/<owner>/vokli.git
cd vokli
npm ci
npm run build
```

Then load the `dist/` folder through `chrome://extensions` → **Load unpacked**, as above.

## Developer setup

```bash
npm ci               # install exact dependency versions from package-lock.json
npm run dev          # rebuild dist/ on change; reload the extension in chrome://extensions
npm run icons        # regenerate icons (requires Python 3 with Pillow)
```

## Development commands

| Command                | Purpose                                                            |
| ---------------------- | ------------------------------------------------------------------ |
| `npm run typecheck`    | TypeScript type check (strict mode)                                |
| `npm run lint`         | ESLint with type-aware TypeScript rules                            |
| `npm run format:check` | Prettier formatting check                                          |
| `npm run format`       | Apply Prettier formatting                                          |
| `npm test`             | Unit tests (Vitest)                                                |
| `npm run test:e2e`     | Build, then run end-to-end tests in Chromium (Playwright)          |
| `npm run check`        | Typecheck, lint, format check and unit tests                       |
| `npm run build`        | Typecheck, production build to `dist/`, then package to `release/` |
| `npm run package`      | Production build and ZIP package only                              |

## Build

```bash
npm run build
```

This produces:

- `dist/` — the unpacked extension, ready to load.
- `release/vokli-<version>.zip` — the same files as a ZIP archive for distribution.

`scripts/package.mjs` verifies that every file referenced by `manifest.json` exists and that the manifest version matches `package.json` before creating the archive.

### Running end-to-end tests

Playwright needs a Chromium build. Either install one with `npx playwright install chromium`, or point VOKLI at an existing Chrome/Chromium binary:

```bash
CHROME_PATH=/path/to/chrome npm run test:e2e
```

End-to-end tests do not run in headless shell mode because extensions require the full Chromium build.

## Testing

- **Unit tests** (`tests/unit`): validation, search, backup format, snippet service rules, storage repository, and popup DOM rendering, including hostile markup.
- **End-to-end tests** (`tests/e2e`): load the built extension and cover manifest permissions, first run, add/search/copy/edit/delete, invalid input, persistence across a browser restart, and export/import/clear.

Known gaps are listed in the [CHANGELOG](CHANGELOG.md) and the final release report. Notably, the right-click context-menu path is covered by unit tests of the service but not driven through a native browser context menu.

## Permissions

| Permission     | Reason                                                        |
| -------------- | ------------------------------------------------------------- |
| `storage`      | Store your snippets in the browser's local extension storage. |
| `contextMenus` | Show the _Save selection to VOKLI_ item when you select text. |

VOKLI declares no host permissions. It cannot read or change web pages.

## Privacy

VOKLI collects nothing, sends nothing, and stores snippets only on your device. See [PRIVACY.md](PRIVACY.md) for details, including data deletion.

## Project structure

```
src/
  background/   service worker: context menu wiring
  popup/        toolbar popup: markup, rendering, controller
  options/      options page: backup and data deletion
  services/     business rules: snippets, backup format
  storage/      storage adapter and snippet repository
  utils/        validation, search, DOM helpers, errors, ids
  types/        shared TypeScript types
  config/       centralized constants and limits
  styles/       shared stylesheet
public/         manifest.json and icons (copied into dist/)
tests/          unit and end-to-end tests
docs/           product requirements and screenshots
scripts/        icon generator and packaging script
```

See [docs/PRD.md](docs/PRD.md) for product scope and [CONTRIBUTING.md](CONTRIBUTING.md) for how to contribute.

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first. Report security issues through [SECURITY.md](SECURITY.md), not public issues.

## Roadmap

Not committed; ordered by value versus privacy risk:

1. Keyboard shortcut to open the popup and focus search.
2. Pinned snippets and tags.
3. Optional encrypted export with a passphrase.
4. Firefox build from the same source.
5. Localization.
6. Text expansion only if it can be built with the user-gesture `activeTab` permission and a documented privacy review.

See [docs/PRD.md](docs/PRD.md) for the full list and non-goals.

## License

MIT. See [LICENSE](LICENSE).

## Naming and trademarks

The VOKLI name has not been checked against trademark registries, business registries, domain availability, or browser-store listings. No legal clearance is claimed.
