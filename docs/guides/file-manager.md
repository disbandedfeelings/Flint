# File Manager

**File Manager** (`Alt+6`) browses real folders on disk through the file
tools.

## Browsing

- Defaults to `~/Downloads`; **Choose folder** opens a native directory
  picker, **Up** navigates to the parent.
- Listings are capped at 2,000 entries per folder.

## Organize by type

**Organize by type · Preview** classifies files in the current folder into
Images, Documents, Archives, Installers, Audio, Video, or Other and shows the
planned moves. **Apply moves** performs them; every move is journaled so
**Undo last organize** restores the previous layout.

## Safety

- Preview is read-only; nothing moves until Apply.
- Moves are plain renames within the same volume; the journal records
  `{from,to}` pairs (reversed on undo).
- The same preview/apply/undo pipeline backs the agent's `copy`/`move`/
  `rename` tools, so AI-initiated reorganizations are undoable too.

## Related agent tools

`list_dir`, `read_file`, `write_file`, `append_file`, `search_files`,
`file_info`, `make_dir`, `copy`, `move`, `rename`, `delete` (Recycle Bin),
`open_path`.
