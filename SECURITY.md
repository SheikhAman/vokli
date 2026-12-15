# Security Policy

## Supported versions

| Version | Supported |
| ------- | --------- |
| 0.1.x   | Yes       |

## Reporting a vulnerability

Please do not open a public GitHub issue for security problems.

Use GitHub's private vulnerability reporting on this repository (Security tab → "Report a vulnerability"). If that option is unavailable, open a public issue that says only "security contact request" with no details, and a maintainer will arrange a private channel.

Please include:

- The VOKLI version and browser version.
- Steps to reproduce, and the expected and actual behaviour.
- The impact you believe it has.

## What to expect

- Acknowledgement within 7 days.
- An assessment and a fix plan within 14 days where possible.
- Credit in the changelog if you want it.

## Scope

In scope: code in this repository, the packaged extension, and the release build.

Out of scope: browser bugs, other extensions, and social engineering. Findings that require an attacker to already control the user's browser profile are generally not VOKLI vulnerabilities, but reports are still welcome.

## Design commitments

VOKLI is built to keep the attack surface small:

- No host permissions, no content scripts, no network requests.
- Stored and imported data is validated before use.
- User content is rendered with `textContent`, not HTML.
- No inline scripts; the default Manifest V3 extension CSP applies.
