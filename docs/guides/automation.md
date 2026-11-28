# Automation workflows

Workflows are saved prompt lists Flint runs on demand or on a schedule.

## Creating one

**Automation** view (`Alt+5`) → type a prompt step → **Add step** → repeat →
**Save**. Give it a name; pick a schedule:

- `manual` — run only via the **Run** button.
- `on-login` — runs once when Flint starts.
- `H M * * *`-style daily cron subset — e.g. `0 9 * * *` runs at 09:00 UTC
  daily. Flint also accepts `every:<minutes>` intervals.

## Running

- **Run** on a workflow row executes its prompts in order through the agent.
- `workflows:run` IPC and the scheduler share the same path, so scheduled and
  manual runs behave identically (same permissions, same audit entries).

## Editing / deleting

**Edit** loads the workflow into the builder; **Delete** removes it after a
confirm. Deleting is permanent — workflows are small JSON records in
`userData/data.json`.

## Tips

- Keep prompts specific; each step is a full agent run with its own step cap.
- Scheduled runs still respect the current permission mode — a risky step at
  3 AM will wait for approval (or fail if the window is closed).
