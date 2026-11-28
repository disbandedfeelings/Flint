# ADR 0003: All Groq traffic originates in the main process

## Status

Accepted

## Context

The renderer is sandboxed with `connect-src 'self'`, so it cannot call
api.groq.com directly even if it wanted to. The API key must never enter the
renderer.

## Decision

All Groq calls — chat completions (SSE streaming), `/models`, and Whisper
transcription — are made by main-process code (`agent.ts`, `security.ts`).
Results reach the renderer only as validated IPC responses and `agent:event`
pushes.

## Consequences

- The key stays inside DPAPI-encrypted storage and is attached to requests in
  main only.
- Streaming is relayed event-by-event to the renderer.
- `FLINT_GROQ_BASE` can repoint the API base for proxies/compatible endpoints.

## Alternatives considered

- **Renderer-side fetch with key injection** — rejected; exposes the key to
  any renderer compromise.
- **Local model runtime** — out of scope; cloud Groq keeps the app small.
