# ADR 0001: Electron as the application shell

## Status

Accepted

## Context

Flint needs native desktop integration: global hotkeys, a tray icon, window
state persistence, native dialogs, screenshots, process control, Start Menu
app enumeration, clipboard access, notifications, and DPAPI-backed secret
storage. It also needs a rich custom UI.

## Decision

Use Electron with a TypeScript main process and a sandboxed renderer.

## Consequences

- Full access to Chromium + Node APIs in the main process; packaging via
  electron-builder is mature.
- Larger binary and memory footprint than native or Tauri — accepted for
  development speed and API coverage.
- Security burden shifts to IPC discipline, which the channel registry and
  sender checks enforce.

## Alternatives considered

- **Tauri** — smaller footprint, but weaker Windows desktop APIs and more
  friction for screenshots/process control.
- **Native (WinUI/.NET)** — best integration, highest cost; UI iteration slow.
