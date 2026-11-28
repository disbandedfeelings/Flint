# Architecture

Flint is a Windows-first Electron desktop AI assistant. It has three layers:

## Main process (`src/main`)

The privileged runtime, written in TypeScript and compiled to `dist/main`.

- `index.ts` — app bootstrap: single-instance lock, window, tray, hotkeys,
  startup wiring.
- `security.ts` — `SecurityRuntime`: settings store, encrypted Groq key,
  permission modes, tool execution, audit log, undo journal, file organizer.
- `agent.ts` — the Groq agent loop: streaming chat completions, tool calls,
  step limit, failure detection.
- `app-ipc.ts` — IPC handlers that need the agent, chat store, or scheduler.
- `data.ts` — `LocalData`: JSON-file-backed chats and workflows.
- `scheduler.ts` — runs `on-login` and cron-like workflows.
- `ipc-registry.ts` — duplicate-proof channel registration with a completeness
  check against `src/shared/channels.ts`.

## Preload (`src/preload`)

A tiny contextBridge script exposing `window.flint`, a typed facade over
`ipcRenderer.invoke`. The renderer never sees Node or Electron APIs.

## Renderer (`src/renderer`)

`index.html` is the original Flint UI (black-hole canvas, floating command
island, sidebar views). `integration.js` wires each view to real data through
`window.flint`. Both are sandboxed: `contextIsolation`, `sandbox`, and
`webSecurity` are on; a strict CSP blocks remote resources.

## Shared (`src/shared`)

Type-only contracts: `channels.ts` (the invoke-channel list) and `types.ts`
(`KurisuAPI`→`FlintAPI`-style API shape, tool 
