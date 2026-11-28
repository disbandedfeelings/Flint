# Preload API — `window.flint`

Defined in `src/preload/index.ts`, typed by `FlintAPI`-shaped `KurisuAPI` in
`src/shared/types.ts` (interface name retained from the original codebase).

## Configuration

| Method | Channel | Notes |
| --- | --- | --- |
| `getConfig()` | `config:get` | model, permissionMode, fullTrust, autoLaunch |
| `setApiKey(key)` | `config:key:set` | DPAPI-encrypted store |
| `removeApiKey()` | `config:key:remove` | |
| `getKeyStatus()` | `config:key:status` | hasKey, state, lastError, storePath |
| `testKey()` | `groq:test` | live Groq `/models` check |
| `listModels()` / `getModels()` | `groq:models` | same channel, two aliases |
| `setModel(model)` | `config:model:set` | validated identifier |
| `setPermissionMode(mode)` | `config:permission:set` | |
| `confirmFullTrust()` | `config:full-trust:confirm` | native dialog |
| `setAutoLaunch(enabled)` | `config:auto-launch:set` | login item |

## Agent

| Method | Channel / event |
| --- | --- |
| `runAgent(prompt, conversationId?)` | `agent:run` |
| `stopRun()` | `agent:stop` |
| `approve(runId, approved)` | `agent:approve` |
| `onAgentEvent(cb)` | `agent:event` push; returns unsubscribe |
| `onKillHotkey(cb)` | `kill-hotkey` push; returns unsubscribe |

## System & apps

`getSystemInfo`, `listProcesses`, `listApplications`, `launchApp(name, action)`,
`killProcess(pid)`, `takeScreenshot`, `recordAndTranscribe(audio)`.

## Files

`listDir(path?)`, `pickFolder()`, `organizePreview(path?)`,
`organizeApply(path?)`, `undoOrganization(id)`, `getLatestUndo()`.

## Data

`getWorkflows`, `saveWorkflow`, `deleteWorkflow`, `runWorkflow`, `getChats`,
`deleteChat`, `saveChatMessage`, `getAuditLog(query?)`, `setWindowState`.

The renderer must treat every resolved value as untrusted unless it is a
simple status string; file contents and tool output arrive inside the agent
delimiters described in the security model.
