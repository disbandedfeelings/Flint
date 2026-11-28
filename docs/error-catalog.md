# Error catalog

Common errors surfaced to the user or logs, and what they mean.

## Key & Groq

| Message | Meaning / fix |
| --- | --- |
| `Paste your Groq API key first.` | Empty key submitted in Settings |
| `The key contains spaces or line breaks` | Copy artifact; re-copy from console.groq.com/keys |
| `does not look like a complete Groq key` | Missing `gsk_` prefix or truncated |
| `Windows secure storage (DPAPI) is not available` | No interactive user session / safeStorage unavailable |
| `Key rejected (401)` | Wrong or revoked key |
| `Rate limited (429)` | Back off and retry |
| `Network error: could not reach Groq` | Connectivity or proxy; check `FLINT_GROQ_BASE` |
| `Groq timed out after 45 seconds` | Model endpoint slow; retry or pick another model |

## Agent loop

| Message | Meaning |
| --- | --- |
| `Flint is already handling a request` | One run at a time; stop it first |
| `I stopped because the same operation failed three times` | Loop detection tripped |
| `I reached the 12-step safety limit` | Agent hit MAX_STEPS; split the task |
| `Run stopped.` / `Stopped by user` | Kill switch (`Ctrl+Alt+K` or Stop) |

## Tools

| Message | Meaning |
| --- | --- |
| `Path is required` / `Invalid path` | Empty or NUL-containing tool path |
| `Note path escapes the vault` | Notes name tried to leave `~/Flint/notes` |
| `run_code must run inside the Flint workspace` | cwd escaped the sandbox root |
| `Command timed out after Ns` | Per-tool timeout fired |
| `Invalid or protected process ID` | kill_process refused system/self PIDs |
| `Undo journal not found` | Journal expired or id wrong |
| `Approval timed out` | No response to a permission prompt for 120 s |

## IPC

| Message | Meaning |
| --- | --- |
| `Unauthorized IPC sender` | Renderer tried to invoke from a foreign webContents |
| `IPC channel contract mismatch` | Startup found missing/extra channels — build bug |
| `Duplicate IPC channel registration` | Two handlers for one channel |
