# Data storage

All paths are under the user's profile; nothing is stored in the install dir.

| Data | Location | Format |
| --- | --- | --- |
| Settings (model, permission mode, encrypted Groq key, auto-launch) | Electron `userData/flint.json` | JSON, atomic tmp+rename writes, serialized through a promise queue |
| Chats and workflows | Electron `userData/data.json` | JSON, same atomic-write pattern, capped at 50 chats |
| Audit log | `%USERPROFILE%\.flint\audit.jsonl` | Append-only JSON Lines |
| Undo journal | Electron `userData/undo-journal.json` | JSON, last 100 move sets |
| Groq diagnostics log | Electron `userData/groq.log` | Timestamped text/JSON lines |
| Crash log | Electron `userData/crash.log` | Timestamped stack traces |
| Window geometry | Electron `userData/window-state.json` | JSON bounds |
| Agent workspaces | `%USERPROFILE%\Flint\workspace\<uuid>\` | Per-run scratch dirs for `run_code` |
| Code workspaces (tools) | `%USERPROFILE%\Flint\workspace` | Default cwd for `run_command` |

The Groq key field inside `flint.json` is base64 ciphertext produced by
`safeStorage.encryptString`; it is useless outside the Windows user account
that created it.

Notes (markdown vault) live in `%USERPROFILE%\Flint\notes` as plain `.md`
files so they remain readable without Flint.
