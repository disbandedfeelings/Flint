# ADR 0004: File-backed JSON storage, no database

## Status

Accepted

## Context

Flint stores settings, chats, workflows, the audit log, and the undo journal.
Volumes are tiny (tens of chats, hundreds of audit lines/day).

## Decision

Plain JSON files under Electron `userData`, written atomically (tmp file +
rename) through a serialized promise queue. The audit log is append-only
JSONL. The notes vault is plain markdown on disk.

## Consequences

- Human-readable, backup-friendly, trivially debuggable.
- No migrations, no native module, no DB dependency.
- Fine at this scale; revisit if chat/audit volumes grow by orders of
  magnitude (e.g. tens of thousands of entries).

## Alternatives considered

- **SQLite** — robust but adds a native dependency and schema management for
  data this small.
- **IndexedDB in renderer** — splits state across processes and complicates
  atomic multi-entity updates.
