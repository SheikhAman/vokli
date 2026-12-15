# Contributing to VOKLI

Thanks for helping. VOKLI is small on purpose. Changes should keep it lightweight, private by default, and easy to read.

## Ground rules

- **Privacy first.** Do not add analytics, telemetry, network requests, accounts, or host permissions without an issue and a discussion first.
- **Minimal permissions.** Any new permission needs a clear user-facing reason and an update to `PRIVACY.md`.
- **No unsafe HTML.** Render user content with `textContent`. Do not use `innerHTML` with user data.
- **No new runtime dependencies** without a strong reason. Discuss first.
- **Tests with behaviour changes.** Bug fixes need a regression test. Features need unit tests and, where relevant, an end-to-end test.

## Getting started

```bash
npm ci
npm run check        # typecheck, lint, format check, unit tests
npm run test:e2e     # builds, then runs end-to-end tests (see README for CHROME_PATH)
```

## Workflow

1. Check existing issues before starting something new.
2. Open an issue for anything larger than a small fix.
3. Create a branch from `main`: `feat/<short-name>`, `fix/<short-name>`, or `docs/<short-name>`.
4. Make focused commits using [Conventional Commits](https://www.conventionalcommits.org/):
   - `feat:` new behaviour
   - `fix:` bug fix
   - `test:` tests only
   - `docs:` documentation only
   - `ci:` workflow changes
   - `chore:` tooling and housekeeping
   - `refactor:` no behaviour change
5. Run `npm run check` and `npm run test:e2e` before opening a pull request.
6. Fill in the pull request template.

## Code style

- TypeScript strict mode. Avoid `any`, non-null assertions, and unchecked casts.
- Keep UI, business logic (`services/`), and browser APIs (`storage/`, `background/`) separate.
- Put shared limits and names in `src/config/constants.ts`.
- Add comments only when they explain _why_, not _what_.
- Prettier and ESLint are enforced in CI.

## Reporting bugs

Use the bug report issue template. Include the browser version, VOKLI version, steps, and the console output when relevant. Never paste real personal snippets into a public issue; reproduce with dummy text.

## License

By contributing, you agree that your contributions are licensed under the MIT License in [LICENSE](LICENSE).
