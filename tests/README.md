# Tests

## Unit tests (src/**/*.test.ts)

Compiled with the app and run by `npm test` via `node --test`:

- `ipc-registry.test.ts` — channel contract: every `INVOKE_CHANNELS` entry is
  registered exactly once.
- `security.test.ts` / `security-helpers.test.ts` — tool manifest, path
  resolution, risk classification, output caps, key validation.
- `notes.test.ts` — vault CRUD, validation, tags, search, wikilinks,
  backlinks, daily notes.
- `schedule.test.ts` — workflow schedule parsing.
- `sse.test.ts` — Groq SSE stream parsing.
- `groq-errors.test.ts` — HTTP error → user message mapping.
- `journal.test.ts` — undo journal persistence and cap.
- `organize.test.ts` — file categorization.
- `search.test.ts` — bounded filesystem search.
- `data.test.ts` — chats/workflows JSON store.

## Scripts

- `smoke-main.ps1` — desktop smoke checks (launched Electron).
- `verify-artifacts.ps1` — packaging artifact checks.
- `launch-*.ps1`, `e2e-*.cjs`, `tmp-*.cjs`, `ui-handler-probe.mjs` — manual
  debugging/QA helpers; not part of `npm test`.

## Channel parity

`npm run check:channels` (`scripts/check-channels.mjs`) verifies the contract
in `src/shared/channels.ts`, the preload `invoke()` calls, and
`docs/ipc-channels.md` stay in sync. Regenerate the doc with
`npm run docs:ipc`.
