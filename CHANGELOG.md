# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [0.2.0] - unreleased

### Added

- Optional image per snippet (PNG, JPEG, WebP or GIF, 512 KB maximum). Image-only snippets are allowed.
- Copy an image snippet to the clipboard as PNG; text is included when present.
- Options page: "How VOKLI works" guide, version number, and links to source, privacy notice and issue tracker.
- Icons for search and snippet actions; empty library explains the three ways to add a snippet.
- Ctrl+Enter (⌘+Enter on Mac) saves the snippet form.

### Fixed

- End-to-end tests failed in CI: the headless shell cannot load extensions; tests now use the full Chromium channel.

### Changed

- Right-click on text or an image opens a small Save dialog. Add a title, or leave it blank to use the first line of text (or “Image”).
- Popup filter: All, Text, Images.
- Images can be saved from a page with right-click when the site serves them with CORS access. Otherwise the dialog explains why.

### Changed

- Titles are stored as entered. A blank title shows the first line of text, and the duplicate preview is hidden.

## [0.1.0] - 2026-12-15

First pre-release MVP. Not yet published to a browser store.

### Added

- Save, edit, delete and search text snippets from the toolbar popup.
- Copy a snippet to the clipboard with one click.
- Right-click "Save selection to VOKLI" on selected text.
- Options page with JSON export, validated import (adds new snippets, never overwrites), and delete-all with typed confirmation.
- Unit tests (Vitest) and end-to-end tests (Playwright, Chromium).
- Packaging script producing a ZIP archive of the production build.
