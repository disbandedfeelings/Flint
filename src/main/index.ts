import { app, BrowserWindow, nativeImage, session } from 'electron';
import type { Tray } from 'electron';
import { SecurityRuntime, registerIpc, primeHardwareCache } from './security';
import { Agent } from './agent';
import { LocalData } from './data';
import { Scheduler } from './scheduler';
import { NotesStore } from './notes';
import { ChannelRegistry } from './ipc-registry';
import { registerAppIpc } from './app-ipc';
import { fatalStartup, installCrashLogging } from './crashlog';
import { listStartAppNames } from './apps';
import { ensureElectronRuntime } from './electron-guard';
import { createMainWindow } from './window';
import { APP_ICON_DATA_URL, isDarwin, registerKillHotkey, setupTray, unregisterHotkeys } from './tray';
import { INVOKE_CHANNELS } from '../shared/channels';

ensureElectronRuntime();

const gotLock = app.requestSingleInstanceLock();
let quitRequested = false;

if (!gotLock) {
  app.quit();
} else {
  let win: BrowserWindow | null = null;
  let tray: Tray | null = null;
  let agent: Agent | null = null;
  let scheduler: Scheduler | null = null;
  const runtime = new SecurityRuntime(() => win);
  const data = new LocalData();
  const notes = new NotesStore();
  const show = () => { if (!win || win.isDestroyed()) return; win.show(); win.restore(); win.focus(); };
  const toggle = () => (win?.isVisible() ? win.hide() : show());
  const icon = nativeImage.createFromDataURL(APP_ICON_DATA_URL);

  app.on('second-instance', () => show());
  installCrashLogging();

  app.whenReady().then(async () => {
    await runtime.init();
    void primeHardwareCache();
    const registry = new ChannelRegistry();
    registerIpc(runtime, () => win, registry);
    agent = new Agent(runtime, () => win, listStartAppNames);
    scheduler = new Scheduler(data, agent, runtime);
    await scheduler.start();
    registerAppIpc(registry, { runtime, data, notes, agent: () => agent, scheduler: () => scheduler, win: () => win });
    registry.assertComplete(INVOKE_CHANNELS);
    session.defaultSession.setPermissionRequestHandler((wc, permission, callback) =>
      callback(permission === 'media' && wc === win?.webContents));
    session.defaultSession.setPermissionCheckHandler((wc, permission) =>
      permission === 'media' && wc === win?.webContents);

    win = await createMainWindow(icon);
    win.on('close', e => { if (!quitRequested) { e.preventDefault(); win?.hide(); } });
    win.on('closed', () => { win = null; });

    tray = setupTray({
      show,
      toggle,
      stopRun: () => { void agent?.stop(); },
      quit: () => { quitRequested = true; scheduler?.stop(); void agent?.stop().finally(() => app.quit()); }
    }, icon);
    registerKillHotkey(() => { void agent?.stop(); }, () => win?.webContents.send('kill-hotkey'));
    notes.watch(() => { if (win && !win.isDestroyed()) win.webContents.send('notes:changed'); });

    app.on('before-quit', event => {
      if (quitRequested) return;
      event.preventDefault();
      quitRequested = true;
      scheduler?.stop();
      unregisterHotkeys();
      tray?.destroy();
      void agent?.stop().finally(() => app.quit());
    });
    app.on('window-all-closed', () => { if (!isDarwin() && quitRequested) app.quit(); });
  }).catch(fatalStartup);
}
