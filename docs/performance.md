# Performance notes

## Startup

- Single-instance lock prevents duplicate processes.
- `primeHardwareCache()` warms the slow `systeminformation` probes
  (osInfo/cpu/gpu/fsSize) in the background after `runtime.init()`.
- The window is created with `show:false` and revealed on `ready-to-show` to
  avoid a white flash.

## System Monitor

- Static hardware data is cached for 60 s (`staticHardware()`), so the view
  only pays for the fast-changing `currentLoad`/`mem`/`networkStats` calls on
  each refresh.
- The renderer polls on its own interval; there is no push channel for sensor
  data.

## Agent loop

- SSE streaming relays tokens as they arrive; the renderer batches DOM updates
  (`scheduleDraw`, 80 ms) instead of re-rendering per token.
- Chat history sent to Groq is capped at the last 12 messages × 20 KB.
- Tool outputs are capped before being appended to the message list
  (64 KB / 1 MB for listings, 16 MB for screenshots).

## Files & notes

- `list_dir` caps at 2,000 entries; `search_files` caps at 100k visited /
  500 matches / 100 s.
- The notes vault `list()` walks at most depth 8 and reads only the first
  8 KB of each note for tag extraction; full reads happen on demand.
- `notes:changed` events are debounced 300 ms so sync tools don't spam reloads.

## Renderer

- The black-hole canvas animation pauses when the window is hidden (tray).
- View switching toggles CSS classes; heavy views (monitor) re-render on their
  data refresh only.
