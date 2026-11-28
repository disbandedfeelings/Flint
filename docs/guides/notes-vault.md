# Notes vault guide

Flint includes an Obsidian-style notes vault: plain markdown files on disk.

## Where notes live

`%USERPROFILE%\Flint\notes\` — one `.md` file per note. Subfolders are
supported and appear as `folder/name.md` in the list. Because notes are plain
files, you can edit them in any editor; Flint watches the folder and refreshes
the view automatically (300 ms debounce).

## Using the Notes view

Sidebar → **Notes** (`Alt+7`).

- **New note** — prompts for a name; `.md` is appended automatically.
- Click a note to open it; the textarea is a raw markdown editor.
- **Preview** — renders headings, bold/italic, code, lists, quotes, and
  `[[wikilinks]]`. Clicking a wikilink opens the target note.
- **Save / Rename / Delete** — rename moves the file; delete sends it to the
  Recycle Bin.
- The filter box matches note names, folders, tags (`#tag`), and is combined
  with the vault-wide content search on the main-process side.

## Wikilinks and backlinks

- `[[Note Name]]` links to `Note Name.md`; `[[Alias|display text]]` shows
  custom text.
- The **Backlinks** panel lists every note that links to the open note.

## Tags

`#tag` tokens are extracted for the list view; keep them lowercase-ish for
consistent filtering.

## Agent integration

The assistant can read, write, search, and rename notes through the same
validated IPC surface — e.g. "create a note called Groceries with milk and
eggs" or "what links to my Ideas note?". Note writes go through the same path
validation as the UI (no path traversal, `.md` only, 2 MB cap).
