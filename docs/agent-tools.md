# Agent tool reference

The agent can call these tools (manifest in `TOOL_SCHEMAS`, `src/main/security.ts`).
Every call is permission-checked, audited, and its output is capped.

## Shell & code

| Tool | Purpose | Risk notes |
| --- | --- | --- |
| `run_command` | Run a shell command (PowerShell default on Windows; `shell` arg can pick `cmd`/`bash`/`powershell`) | Always risky; cwd defaults to `~/Flint/workspace` |
| `run_code` | Write `main.<ext>` into a scratch dir and run it (python/node/powershell/batch) | Always risky; must stay inside the workspace |

## Files

| Tool | Purpose |
| --- | --- |
| `read_file` | Read a file (output wrapped as untrusted data) |
| `write_file` / `append_file` | Create or extend a file |
| `list_dir` | Directory listing (1 MB cap) |
| `search_files` | Bounded name/content/min-size search (100k entries, 500 matches, 100 s) |
| `file_info` | Size, timestamps, type |
| `make_dir` | Create directory tree |
| `copy` / `move` / `rename` | Journaled for undo |
| `delete` | Sends to the Recycle Bin via `shell.trashItem` |

## System

| Tool | Purpose |
| --- | --- |
| `open_path` | Open a file/URL with the OS handler |
| `launch_app` | Start Menu app open/close (Windows) |
| `list_processes` | Top 500 processes (1 MB cap) |
| `kill_process` | Kill a process tree (protected PIDs rejected) |
| `get_system_info` | OS/CPU/GPU/disk/network/temp snapshot |
| `clipboard_read` / `clipboard_write` | Clipboard access (read wrapped as untrusted) |
| `take_screenshot` | 1600×900 desktop capture (16 MB cap) |
| `notify` | Desktop notification |

## Notes for prompt authors

- Writes inside `~/Flint/workspace` are not "risky" in ask-risky mode; writes
  elsewhere always prompt.
- `run_code` scratch dirs accumulate under the workspace — clean them with
  `run_command` if needed.
- Tool results are truncated at 64 KB (1 MB for listings); ask for narrower
  queries (`search_files`, `list_dir` on subfolders) when output is cut.
