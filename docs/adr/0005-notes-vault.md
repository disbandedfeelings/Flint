# ADR 0005: Markdown-file notes vault

## Status

Accepted

## Context

Flint needs a notes feature comparable to Obsidian: durable, user-owned
data that works with external editors and survives app updates. The vault
must stay inside the existing security model (no database credentials, no
network dependency for reads/writes) and the privileged main process must
remain the only component touching the filesystem.

## Decision

Notes are plain `.md` files under `%USERPROFILE%\Flint\notes`, managed by a
`NotesStore` in the main process. All names are validated to stay inside the
vault root (path traversal and Windows reserved names rejected), individual
files are capped at 2 MB, and deletes go through the OS recycle bin path
used elsewhere in the app.

`[[wikilinks]]` and `#tags` are extracted on read; `notes:backlinks` scans
the vault for inbound links, and `notes:search` does case-insensitive
full-text matching with snippets. `fs.watch` (recursive on Windows) pushes
`notes:changed` to the renderer so external edits appear live.

## Consequences

- Notes are durable, diffable, and editable with any markdown tool.
- No index database to keep in sync; searches scan the vault (fine at
  personal-vault scale).
- Link/tag semantics are intentionally minimal — no graph view yet; the
  data model leaves room for one.
