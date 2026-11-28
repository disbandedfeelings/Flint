# Changelog

All notable changes to Flint are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added
- Interface overhaul: design tokens (color, spacing, radii, type, motion),
  themed scrollbars, skeleton loaders, empty states, toast variants, a
  keyboard-shortcuts overlay (`?` or F1), markdown rendering for assistant
  replies, inline approve/deny cards, copy buttons on code blocks, note
  dirty tracking with Ctrl+S, context-aware command suggestions, utilization
  bars in System Monitor, tool filters in Activity, file-type colors in File
  Manager, workflow schedule badges, and an About panel.
- `src/renderer/styles.css` now serves all renderer styles.

### Changed
- Chat bubbles, panels, chips, buttons and nav island restyled for a
  consistent premium look; assistant replies render as markdown.

### Fixed
- Command suggestions now reach the real agent instead of the prototype path.
- Removed the fake agent-state switcher from the overview.

### Added
- Rebranded the application from Kurisu AI Center to Flint.
- Notes vault: Obsidian-style markdown notes at `~/Flint/notes` with wikilinks,
  tags, content search, backlinks, daily notes, live preview, vault file
  watching, and `notes:*` IPC channels.
- Daily notes (`YYYY-MM-DD.md`) via the Notes view Today button.
- Documentation set: architecture, security model, threat model, IPC contract
  and channel reference, preload API, data storage, packaging, development,
  troubleshooting, glossary, user guides, and ADRs.
- GitHub tooling: CI and release workflows, issue/PR templates, dependabot,
  CODEOWNERS.
- Tooling: `npm run typecheck`, `format`, `check:channels`, `docs:ipc`,
  `verify`.
- Unit tests for notes, schedules, SSE parsing, Groq errors, journal,
  organize categories, file search, and local data.

### Changed
- Main process split into focused modules: window, tray, crashlog, csp,
  apps, electron-guard, sse, groq-errors, system-prompt, search, organize,
  code-runner, journal, json-store, groq-log, schedule.
- `config:get` now includes the app version.

### Fixed
- README vault path escaping.
