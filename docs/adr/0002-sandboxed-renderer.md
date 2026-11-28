# ADR 0002: Sandboxed renderer with contextBridge-only API

## Status

Accepted

## Context

The renderer renders AI-generated and file-derived content — both untrusted.
A compromised renderer must not gain Node access, read the API key, or open
arbitrary IPC.

## Decision

`contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`,
`webSecurity: true`, `allowRunningInsecureContent: false`. The only bridge is
`contextBridge.exposeInMainWorld('flint', api)` in the preload, and a strict
CSP injected both as a meta tag and via `onHeadersReceived`.

## Consequences

- Renderer code cannot `require` anything; all privileged work is an IPC call.
- Every new capability must be deliberately added to channels + preload +
  types — more ceremony, much smaller blast radius.
- `spellcheck` is disabled and remote fonts/scripts are blocked by CSP.

## Alternatives considered

- **nodeIntegration with careful code** — rejected; one XSS becomes RCE.
- **Utility process / separate frontend origin** — added complexity without
  meaningful gain over the sandbox.
