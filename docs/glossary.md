# Glossary

- **Agent run** — one user prompt processed by the Groq tool-calling loop,
  identified by a `runId`.
- **Approval** — user consent for a tool call, required by the permission
  modes.
- **Audit log** — append-only JSONL record of every tool execution.
- **Channel** — a named IPC endpoint in `INVOKE_CHANNELS`.
- **Command island** — the floating prompt bar at the bottom of the UI.
- **Full trust** — permission mode that skips per-tool approvals after an
  explicit confirmation.
- **Groq** — the LLM provider; all model and Whisper calls go through its
  OpenAI-compatible API from the main process.
- **Internal run** — tool executions triggered by UI views (ids like `system`,
  `files`, `ui-*`) that skip step display and some prompts.
- **Journal / undo** — record of file moves made by organize/rename tools,
  used to restore the previous layout.
- **Permission mode** — `ask-every-time`, `ask-risky`, or `full-trust`.
- **Tool** — a named desktop capability (`read_file`, `run_command`, …) the
  agent can invoke.
- **Untrusted data** — tool output wrapped in delimiters that the agent must
  not treat as instructions.
- **Vault** — the folder of markdown notes (`~/Flint/notes`).
- **Workflow** — a saved list of prompts with a schedule, run by `Scheduler`.
- **Workspace** — `~/Flint/workspace`, the default sandbox cwd for commands
  and `run_code` scratch directories.
