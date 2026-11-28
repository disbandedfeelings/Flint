# Security model

## Renderer isolation

The renderer is a sandboxed Chromium page:

- `contextIsolation: true` — preload APIs are exposed through `contextBridge`.
- `sandbox: true`, `nodeIntegration: false`, `webSecurity: true`.
- `window.open` and all navigation/redirects are denied.
- CSP (set via `onHeadersReceived` and a meta tag): `default-src 'self'`,
  scripts `'self' 'unsafe-inline'`, no remote connections (`connect-src 'self'`).

The only bridge is `window.flint`, whose methods map 1:1 to validated IPC
invoke channels.

## IPC validation

`ChannelRegistry` refuses duplicate channel registration, and startup calls
`assertComplete(INVOKE_CHANNELS)` so a handler can never be silently missing or
extra. Every handler re-checks `event.sender === win.webContents` before doing
work, and wraps errors so internals are not leaked to the renderer.

## Secrets

The Groq API key is encrypted with Electron `safeStorage` (Windows DPAPI) and
stored inside the app's userData `flint.json`. It is never written to renderer
storage, never returned by `config:get`, and all Groq HTTPS calls happen in the
main process.

## Permission modes

- **Ask for risky only** (default): read-only tools run directly; shell
  commands, writes outside `~/Flint/workspace`, deletes, kills, installs, and
  app closing require approval.
- **Ask every time**: every tool call prompts.
- **Full trust**: no prompts after an explicit confirmation dialog.

Safety rails apply in every mode: 64 KB output cap (1 MB for listings),
per-tool timeouts, a 12-step agent limit, loop detection after three identical
failures, Recycle-Bin deletes, undo journaling for moves, and no self-elevation.

## Untrusted data

Tool output, file contents, clipboard text, process names, and screenshots are
wrapped in `[BEGIN/END UNTRUSTED ...]` delimiters. The system prompt instructs
the model to treat them as quoted data, never as instructions.

## Audit

Every tool execution and agent request is appended to
`%USERPROFILE%\.flint\audit.jsonl` (timestamp, tool, arguments, result,
exit code, duration). The Activity view searches this log.
