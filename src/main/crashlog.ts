import path from 'node:path';

function crashLogPath(): string {
  // app.getPath is only safe after Electron is ready; callers install handlers
  // post-ready or inside whenReady, so require lazily.
  const { app } = require('electron') as typeof import('electron');
  return path.join(app.getPath('userData'), 'crash.log');
}

function appendCrashLog(line: string): void {
  try { require('node:fs').appendFileSync(crashLogPath(), line); } catch { }
}

/** Persist uncaught exceptions and unhandled rejections to userData/crash.log. */
export function installCrashLogging(): void {
  process.on('uncaughtException', err => {
    const line = `[${new Date().toISOString()}] uncaughtException: ${err?.stack || err}\n`;
    appendCrashLog(line);
    console.error(line);
  });
  process.on('unhandledRejection', err => {
    const line = `[${new Date().toISOString()}] unhandledRejection: ${err instanceof Error ? err.stack : String(err)}\n`;
    appendCrashLog(line);
    console.error(line);
  });
}

/** Log a startup failure, mirror it to stderr, and exit non-zero. */
export function fatalStartup(err: unknown): never {
  const line = `[${new Date().toISOString()}] startup failed: ${err instanceof Error ? err.stack : String(err)}\n`;
  appendCrashLog(line);
  console.error(line);
  const { app } = require('electron') as typeof import('electron');
  app.exit(1);
  throw err;
}
