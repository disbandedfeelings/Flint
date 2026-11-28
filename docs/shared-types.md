# Shared types

`src/shared` contains the only code shared between processes — deliberately
kept type-only plus the channel list so nothing privileged leaks into the
renderer bundle.

## `channels.ts`

`INVOKE_CHANNELS` — the single source of truth for every
`ipcRenderer.invoke` channel. `ChannelRegistry.assertComplete` fails startup
if main registers a channel not in this list, or misses one that is.

## `types.ts`

- `PermissionMode` — `'ask-every-time' | 'ask-risky' | 'full-trust'`.
- `ToolName` — union of all 22 desktop tools.
- `ToolCall` / `ToolResult` — agent tool-call request/response shapes.
- `AgentEvent` / `AgentEventType` — push events: `text`, `step`,
  `tool-start`, `tool-output`, `tool-end`, `approval`, `done`, `error`.
- `GroqConnectionState`, `GroqTestResult`, `KeyStatus` — key/model status
  surfaced in Settings.
- `UndoInfo` — journal entry summary for the File Manager undo button.
- `KurisuAPI` — the full `window.flint` surface (name kept for compatibility
  with the original prototype; exposed as `flint` at runtime).

## Conventions

- Keep this file dependency-free (no Electron, no Node imports).
- Prefer extending unions/enums here over ad-hoc strings in features.
- Anything crossing IPC must be JSON-serializable.
