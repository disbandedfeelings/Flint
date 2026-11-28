# System Monitor

**System Monitor** (`Alt+7`) shows live hardware telemetry via the
`systeminformation` package.

## Panels

- **CPU** — load %, brand, temperature when available.
- **Memory** — used/total and percentage.
- **GPU** — per-controller utilization and VRAM.
- **Disk** — per-mount used/total.
- **Network** — per-interface receive/transmit rates.
- **Processes** — top 500 processes with CPU%, memory, and a **Stop** button
  (routes through `kill_process`, which kills the whole tree).

## Performance notes

Mostly-static probes (osInfo, cpu, gpu, fsSize) are cached for 60 seconds and
warmed at startup (`primeHardwareCache`) so the view opens quickly; the view
refreshes the fast-changing load/memory/network stats on its own interval.

## Data path

`get_system_info` and `list_processes` run as internal tool executions
(run ids `system` / `processes`) — they skip approval prompts and step
rendering because they are read-only UI refreshes.
