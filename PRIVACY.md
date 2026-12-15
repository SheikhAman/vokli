# VOKLI Privacy Notice

This document describes what VOKLI 0.1.0 does with data. It reflects the code in this repository. If the code and this document ever disagree, treat that as a bug and report it under [SECURITY.md](SECURITY.md) or as a regular issue.

## Summary

- VOKLI does **not** collect personal information.
- VOKLI has **no** analytics, telemetry, crash reporting, accounts, or remote servers.
- VOKLI makes **no network requests**. It contains no code that sends data off your device.
- Your snippets stay in the browser's local extension storage on your device.
- VOKLI cannot read or change web pages. It requests no host permissions.

## What information is collected

Nothing is collected by the developers or by any third party.

The only data VOKLI handles is what you type or select yourself:

- Snippet titles (optional, up to 80 characters).
- Snippet text (required, up to 10,000 characters).
- Timestamps for when each snippet was created and last updated.
- Optional tags, a favorite flag and a copy count for each snippet. The copy count is a local number used only for the Most used sort. It is never sent anywhere.
- Images you choose from your device (PNG, JPEG, WebP or GIF, up to 512 KB each). They are stored inside the snippet as base64 text.
- Text you select on a web page and save through the right-click menu. While the Save dialog is open, that text is held in `chrome.storage.session`, which is cleared when the browser closes. VOKLI receives only the selected text, not the page address, page content, or anything else on the page.

## What information is stored

All snippets are stored with `chrome.storage.local`, the browser's extension-local storage on your device:

- One storage entry per snippet, containing its ID, title, text, and timestamps.
- A schema version marker used to detect data written by incompatible future versions.

`chrome.storage.local` is not synced by VOKLI. It is not sent to any cloud account by VOKLI. Browser features outside VOKLI's control (for example, full-profile backups you create yourself) may include this data.

## Does information leave the device?

Only when you choose to:

- **Copy** places a snippet's text on the system clipboard. Other applications can then read the clipboard. VOKLI does not read the clipboard.
- **Share** opens the operating system's share sheet when the browser provides one. VOKLI does not send the snippet anywhere itself; you choose the destination in the system dialog. Where there is no share sheet, VOKLI copies the snippet to the clipboard instead.
- **Save as file** creates a local file through the browser's normal download flow. It needs no extra permission and makes no network request.
- **Copy** of an image snippet places a PNG copy on the system clipboard.
- **Right-click save** of an image downloads that image from its site in the background. The request is the same as opening the image in a tab. Sites that block cross-origin downloads cause a clear error instead.
- **Export** creates a JSON file and downloads it to the location your browser uses for downloads. The file is not encrypted. Anyone with access to the file can read your snippets.

VOKLI itself never uploads or transmits any data.

## Third-party services

None. VOKLI does not load remote scripts, fonts, images, or APIs. All code and assets are packaged in the extension.

## Permissions and their purposes

| Permission     | Why it is requested                                                                    |
| -------------- | -------------------------------------------------------------------------------------- |
| `storage`      | Saves your snippets locally in extension storage.                                      |
| `contextMenus` | Adds the "Save selection to VOKLI" item to the right-click menu when text is selected. |

VOKLI declares no `host_permissions` and no `activeTab` permission, so it cannot read or change the content of any website. The right-click handler receives only the selected text that Chrome passes to the extension when you click the menu item.

Clipboard writes happen in response to your click on **Copy** and do not require a separate permission.

## Data deletion

- **Delete one snippet:** use **Delete** in the popup and confirm.
- **Delete everything:** open **Options**, type `DELETE`, and choose **Delete all snippets**. This removes all VOKLI snippet entries and the schema marker from local extension storage.
- **Remove the extension:** uninstalling VOKLI removes its extension storage from your browser profile.
- **Exported files** are not touched by any of the above. Delete them yourself.

Deletion takes effect immediately on this device. VOKLI keeps no copies elsewhere, so there is nothing else to request deletion of.

## Children

VOKLI does not knowingly collect any information from anyone, including children.

## Changes to this notice

Any change in data handling will be listed in [CHANGELOG.md](CHANGELOG.md) and reflected in this document in the same release.

## Contact

Questions about this notice can be opened as a GitHub issue on the project repository. Do not include personal or sensitive data in public issues. For security-sensitive matters, follow [SECURITY.md](SECURITY.md).
