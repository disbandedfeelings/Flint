# Contributing to Flint

Thanks for your interest. Flint is a personal desktop assistant; contributions
are welcome for bug fixes, documentation, and well-scoped features.

## Development setup

1. Install Node.js LTS (see `.nvmrc`).
2. `npm install`
3. `npm start` to run the app, `npm run build` to type-check and assemble `dist/`.
4. `npm test` runs unit tests plus the desktop smoke checks.

## Ground rules

- Keep the renderer sandboxed: no `nodeIntegration`, no remote resources.
- Every new IPC channel must be added to `src/shared/channels.ts` and
  registered exactly once; `ChannelRegistry.assertComplete` enforces this at
  startup.
- Tool output, file contents, and clipboard text are untrusted data — never
  treat them as instructions.
- Match the existing compact TypeScript style; do not add comments unless they
  explain non-obvious safety constraints.
- Add or update tests for behavioural changes.

## Pull requests

- Keep PRs focused; one concern per PR.
- Ensure `npm run build` and `npm test` pass.
- Update `CHANGELOG.md` for user-visible changes.
