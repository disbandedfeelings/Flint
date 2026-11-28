# Window, tray & hotkeys

## Window behaviour

- Flint is a borderless-feeling always-available assistant: closing the window
  hides it to the tray rather than quitting.
- Position and size persist to `userData/window-state.json` (debounced 400 ms
  on resize/move; maximized state is restored on launch).
- `window:state` IPC lets the renderer request a specific geometry.

## Tray

Left-click toggles show/hide. The tray menu offers:

- **Show Flint**
- **Stop current run** — aborts the agent and kills child processes
- **Quit Flint** — stops the scheduler and agent, then exits

## Global hotkeys

| Hotkey | Action |
| --- | --- |
| `Ctrl+Alt+Space` | Toggle window visibility |
| `Ctrl+Alt+K` | Stop run + kill process tree; also sends `kill-hotkey` to the renderer |

Both are registered with `globalShortcut` at startup and unregistered on quit.
Single-instance lock means a second launch just shows the existing window.
