# Permission modes

Set under **Settings → Computer control**.

## Ask for risky only (default)

Read-only tools (`read_file`, `list_dir`, `search_files`, `file_info`,
`list_processes`, `get_system_info`, `clipboard_read`, `take_screenshot`,
`notify`) run immediately. Everything else — shell commands, writes outside
`~/Flint/workspace`, deletes, process kills, installs, closing apps — asks
first via an approve/cancel prompt.

## Ask every time

Every tool call requires approval, including reads.

## Full trust

No prompts after an explicit warning dialog. Use only if you accept that the
agent can modify or delete files without asking.

## Always-on rails

- 64 KB output cap (1 MB for directory listings), per-tool timeouts.
- Agent loop capped at 12 steps; three identical failures stop the run.
- Deletes go to the Recycle Bin; move/rename operations are journaled.
- Commands never self-elevate; admin actions must be done by the user.
- Every tool call lands in the audit log (`Activity` view).
