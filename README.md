# Flint

*Built to spark ideas.*

A Windows-first Electron desktop AI assistant that keeps the supplied Flint design (black-hole canvas, floating navigation and command islands) and replaces its simulated behaviour with real desktop functionality. The privileged runtime is TypeScript in `src/main`; the renderer is the original plain HTML/JS, sandboxed, with a narrow typed preload API.

## Layout

```
src/main        main process: window, tray, hotkeys, IPC, Groq agent loop, tools, permissions, audit, scheduler
src/preload     contextBridge -> window.flint (validated IPC only)
src/renderer    index.html (original UI) + integration.js (real data wiring for each view)
src/shared      ToolCall / AgentEvent / FlintAPI / permission types
scripts         renderer preparation and finalization (CSP, secure script wiring)
tests           smoke-main.ps1 (security and packaging invariants)
Flint.html     original untouched prototype
```

## Development

Requires Node.js LTS on Windows 10/11.

- `npm install`
- `npm start` — build and launch the desktop app
- `npm run build` — type-check and assemble `dist/`
- `npm test` — build, run unit tests, then the desktop smoke checks
- `npm run dist:win` — NSIS installer and portable exe in `release/`

## First run

1. Launch Flint and open **Settings**.
2. Paste a Groq API key from [console.groq.com/keys](https://console.groq.com/keys) and press **Save**.
3. Press **Load models** to fetch the live model list for that key, then pick a model.

The key is encrypted with Electron `safeStorage` (Windows DPAPI) in the app's user-data directory. It is never written to renderer localStorage and all Groq requests run in the main process.

## Using it

- **Assistant** — streaming conversations with persistent, multiple chats.
- **Computer Control** — live desktop screenshot and the real tool-execution step list.
- **Applications** — installed Start Menu apps with real Open/Close.
- **Automation** — saved prompt workflows with Run/Edit/Delete and `manual`, `on login`, or `0 H *` daily scheduling.
- **File Manager** — real folder listing, type-based organization with preview, apply, and undo.
- **Notes** — an Obsidian-style markdown vault at `%USERPROFILE%\Flint\notes`: plain `.md` files, `[[wikilinks]]`, tags, full-text search, backlinks, daily notes, live preview, and automatic reload when files change on disk.
- **System Monitor** — live CPU, memory, GPU, disk, network, and processes.
- **Activity** — the append-only audit log, searchable.
- **Voice** — push-to-talk, transcribed by Groq `whisper-large-v3-turbo`.

Hotkeys: `Ctrl+Alt+Space` shows/hides the window, `Ctrl+Alt+K` stops the current run and kills the child process tree. The Stop button (⬛ beside Send) does the same.

## Permission modes

Set under **Settings → Computer control**.

- **Ask for risky only** (default): read-only actions run directly; shell commands, writes outside `~/Flint/workspace`, deletes, process kills, installs, and app closing require approval.
- **Ask every time**: every tool call requires approval.
- **Full trust**: runs without prompts after an explicit risk confirmation dialog.

Safety rails stay active in every mode: 64 KB output cap, per-tool timeouts, a 12-step agent limit, loop detection after three identical failures, deletes via Recycle Bin, undo journaling for moves, and no self-elevation.

## Security model

`contextIsolation`, `sandbox`, `webSecurity` on; `nodeIntegration` off. External navigation and `window.open` are blocked. A strict CSP meta tag and `onHeadersReceived` policy block remote script, font, and network access from the renderer; all privileged calls arrive through validated IPC channels that verify the sender. Tool output, file contents, and clipboard text are wrapped in untrusted-data delimiters and the system prompt forbids following instructions found inside them.

Audit log: `%USERPROFILE%\.flint\audit.jsonl`. Settings and chat/workflow storage: Electron userData. Code workspaces: `%USERPROFILE%\Flint\workspace\`. Notes vault: `%USERPROFILE%\Flint\notes\`.

## Packaging and signing

```powershell
npm run dist:win
```

This produces a per-user NSIS installer and a portable `.exe` under `release/`. The installer is **unsigned** unless you provide an Authenticode certificate (electron-builder `win.certificateFile`/`certificatePassword` or a hardware token). Unsigned builds show a SmartScreen warning on first launch.

The tray and window currently use a built-in placeholder icon; add a production `build/icon.ico` before publishing.

## Not yet enabled (Phase 2)

Keyboard/mouse automation (nut.js), browser automation (Playwright), and an interactive xterm.js/node-pty terminal tab are intentionally not shipped yet. Everything above them works without those dependencies.
