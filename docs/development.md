# Development

Requires Node.js LTS on Windows 10/11.

## Commands

| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies |
| `npm start` | Build then launch the desktop app |
| `npm run build` | `clean` + `tsc` + renderer preparation/finalization into `dist/` |
| `npm test` | Build, run `node --test` unit tests, then `tests/smoke-main.ps1` |
| `npm run dist:win` | Build Windows installer + portable exe |

## Layout

See [architecture.md](architecture.md). Renderer sources are plain
HTML/CSS/JS in `src/renderer`; `scripts/prepare-renderer.cjs` injects the CSP
meta tag and `scripts/finalize-renderer.cjs` rewrites script wiring for the
sandboxed context.

## Debugging

- Renderer console messages with level ≥ warning are forwarded to the main
  process stdout (`[renderer] ...`).
- `userData/crash.log` captures uncaught exceptions and unhandled rejections.
- `userData/groq.log` records Groq connection state transitions.
- `ELECTRON_RUN_AS_NODE=1` launches are detected and relaunched as a real
  Electron app so editor/CI shells do not break `npm start`.

## Conventions

- Strict TypeScript (`strict: true`), CommonJS output.
- Compact style; comments only for non-obvious safety constraints.
- New IPC channels must satisfy the `INVOKE_CHANNELS` contract.
