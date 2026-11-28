# Security Policy

## Reporting a vulnerability

Please do not open a public issue for security reports. Contact the maintainer
directly with a description of the issue, reproduction steps, and potential
impact.

## Scope

Flint is a Windows-first Electron desktop app. The security-sensitive surface
is:

- The privileged main process (`src/main`) which holds the Groq API key
  (encrypted via Electron `safeStorage` / Windows DPAPI) and executes tools.
- The IPC boundary between the sandboxed renderer and main
  (`src/shared/channels.ts`, `src/main/ipc-registry.ts`).
- Tool execution rails: output caps, timeouts, permission modes, recycle-bin
  deletes, and the undo journal.

## Model

- `contextIsolation`, `sandbox`, and `webSecurity` are enabled; `nodeIntegration`
  is off. The renderer has no Node access.
- All privileged calls go through validated IPC channels; every handler verifies
  the sender is the app's own `webContents`.
- Tool output and file contents are wrapped in untrusted-data delimiters and
  the agent system prompt forbids following instructions found inside them.
- A strict CSP blocks remote script, font, and network access from the renderer.
- Deletes go to the Recycle Bin; file moves are journaled for undo; commands
  have timeouts and a 64 KB output cap; the app never self-elevates.

See `docs/security-model.md` and `docs/threat-model.md` for details.
