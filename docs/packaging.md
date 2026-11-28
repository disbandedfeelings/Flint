# Packaging and releases

Flint uses [electron-builder](https://www.electron.build/) (config in
`package.json` → `build`).

## Commands

- `npm run dist:win` — clean build, then NSIS installer + portable exe into
  `release/`.
- `npm run dist` — all configured targets.

## Windows targets

- `nsis` — per-user installer (`oneClick: false`, lets the user pick the
  install directory, creates Desktop and Start Menu shortcuts).
- `portable` — single `.exe`, no install.

Artifact names: `Flint-Setup-<version>-<arch>.exe` and
`Flint-Portable-<version>-<arch>.exe`.

## Signing

Builds are **unsigned** unless an Authenticode certificate is supplied
(`win.certificateFile`/`certificatePassword` or a hardware token). Unsigned
installs trigger a SmartScreen prompt on first run.

## Icons

The tray and window currently use a built-in placeholder. Drop a production
`build/icon.ico` before publishing.

## Other platforms

`mac` (dmg/zip) and `linux` (AppImage/deb) targets are configured but the app
is Windows-first: app enumeration, process control, and shell integration are
implemented for Windows.
