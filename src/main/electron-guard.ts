/**
 * If this process was started with ELECTRON_RUN_AS_NODE=1 (common when launched
 * from an editor/CI shell that exported it), Electron behaves as plain Node and
 * `electron.app` is undefined. Relaunch ourselves as a real Electron app so the
 * desktop UI still opens; otherwise exit with a clear error.
 */
export function ensureElectronRuntime(): void {
  if (process.versions.electron) return;
  const { spawn } = require('node:child_process');
  const electronBin = process.env.ELECTRON_OVERRIDE_DIST_PATH
    ? require('node:path').join(process.env.ELECTRON_OVERRIDE_DIST_PATH, 'electron.exe')
    : null;
  if (process.env.ELECTRON_RUN_AS_NODE === '1' && electronBin) {
    const env = { ...process.env };
    delete env.ELECTRON_RUN_AS_NODE;
    spawn(electronBin, [process.argv[1], ...process.argv.slice(2)], { env, detached: true, stdio: 'ignore' }).unref();
    process.exit(0);
  }
  console.error('[Flint] Electron APIs are unavailable (ELECTRON_RUN_AS_NODE=1). Launch the app via "npm start" or the installed Flint shortcut.');
  process.exit(1);
}
