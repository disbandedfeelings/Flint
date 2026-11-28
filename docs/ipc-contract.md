# IPC contract

## Direction

- **Invoke** (renderer → main): `window.flint.*` methods call
  `ipcRenderer.invoke(channel, ...args)`. Handlers are registered in
  `src/main/security.ts` (`registerIpc`) and `src/main/app-ipc.ts`
  (`registerAppIpc`).
- **Events** (main → renderer): `agent:event` pushes `AgentEvent` objects;
  `kill-hotkey` notifies the renderer to abort the current run.

## Guarantees

1. Every invoke channel is listed in `src/shared/channels.ts`
   (`INVOKE_CHANNELS`). Startup fails if the registry and the list disagree.
2. Every handler verifies `event.sender` is the app's own `webContents`.
3. Handler arguments are validated inside the main process; the preload layer
   performs no trust decisions.
4. Errors are re-thrown as `Error(message)` so stack traces and internals do
   not cross the bridge.

## Adding a channel

1. Add the channel string to `INVOKE_CHANNELS`.
2. Register exactly one handler via `registry.handle` (or the `safe()` helper
   in `registerIpc`).
3. Expose a typed method on `FlintAPI` in `src/shared/types.ts`.
4. Implement it in `src/preload/index.ts`.
5. `npm run build && npm test` — the registry completeness check and unit
   tests will catch mismatches.
