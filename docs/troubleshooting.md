# Troubleshooting

## App won't start / exits immediately

- Make sure you launched via `npm start` or the installed shortcut, not plain
  `node`. If `ELECTRON_RUN_AS_NODE=1` is set in your shell, unset it.
- Check the Electron `userData/crash.log` for the last error.

## "No Groq API key is stored"

Open **Settings**, paste a key from console.groq.com/keys, press **Save**,
then **Test key**. Keys must match `gsk_...` with no spaces.

## "Windows secure storage (DPAPI) is not available"

`safeStorage` requires an interactive Windows user session. Run Flint while
logged in normally — not as a service or under remote/locked contexts.

## Key saves but Test key fails

- `rejected (401)` — wrong or revoked key; paste a fresh one.
- `rate-limited (429)` — wait and retry.
- `network-error` — check connectivity to `api.groq.com`; a proxy may be
  required (`FLINT_GROQ_BASE` can point at a compatible endpoint).

## Approval prompts never appear / commands hang

The approval dialog is a renderer `confirm()`. If the window is hidden, show
it with `Ctrl+Alt+Space`. `Ctrl+Alt+K` or the Stop button kills the run.

## Packaged app shows SmartScreen warning

Expected for unsigned builds. Click **More info → Run anyway**, or sign the
binaries (see packaging.md).

## Changes to `src/` don't show up

`npm start` rebuilds first. If you run `electron .` directly, run
`npm run build` manually — `dist/` is what Electron loads.
