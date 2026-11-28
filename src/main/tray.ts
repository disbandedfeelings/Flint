import { globalShortcut, Menu, NativeImage, Tray } from 'electron';

export interface TrayDeps {
  show: () => void;
  toggle: () => void;
  stopRun: () => void;
  quit: () => void;
}

export const APP_ICON_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAFElEQVR42mP8z8Dwn4ECwESJgUkBAMmLAQH4jz4oAAAAAElFTkSuQmCC';

/**
 * System tray icon, context menu, and the Ctrl+Alt+Space toggle hotkey.
 * Returns the Tray so the caller can destroy it during shutdown.
 */
export function setupTray(deps: TrayDeps, icon: NativeImage): Tray {
  const tray = new Tray(icon);
  tray.setToolTip('Flint');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Show Flint', click: deps.show },
    { label: 'Stop current run', click: deps.stopRun },
    { type: 'separator' },
    { label: 'Quit Flint', click: deps.quit }
  ]));
  tray.on('click', deps.toggle);
  globalShortcut.register('Control+Alt+Space', deps.toggle);
  return tray;
}

/** Register the kill-switch hotkey; sends `kill-hotkey` to the renderer. */
export function registerKillHotkey(stopRun: () => void, sendKillHotkey: () => void): void {
  globalShortcut.register('Control+Alt+K', () => {
    stopRun();
    sendKillHotkey();
  });
}

export function unregisterHotkeys(): void {
  globalShortcut.unregisterAll();
}

export function isDarwin(): boolean {
  return process.platform === 'darwin';
}
