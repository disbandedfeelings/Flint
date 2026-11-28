import { app, BrowserWindow } from 'electron';
import path from 'node:path';
import fs from 'node:fs/promises';
import { RENDERER_CSP } from './csp';

export interface WindowState {
  width?: number;
  height?: number;
  x?: number;
  y?: number;
  maximized?: boolean;
}

async function loadWindowState(): Promise<WindowState> {
  const file = path.join(app.getPath('userData'), 'window-state.json');
  try { return JSON.parse(await fs.readFile(file, 'utf8')); } catch { return {}; }
}

/**
 * Create the main application window: sandboxed renderer, CSP headers,
 * navigation lockdown, and debounced geometry persistence.
 */
export async function createMainWindow(icon: Electron.NativeImage): Promise<BrowserWindow> {
  const state = await loadWindowState();
  const file = path.join(app.getPath('userData'), 'window-state.json');
  const win = new BrowserWindow({
    width: Math.max(760, state.width || 1100),
    height: Math.max(560, state.height || 760),
    ...(Number.isInteger(state.x) ? { x: state.x } : {}),
    ...(Number.isInteger(state.y) ? { y: state.y } : {}),
    show: false,
    backgroundColor: '#030304',
    icon,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      spellcheck: false
    }
  });
  win.removeMenu();
  win.webContents.session.webRequest.onHeadersReceived((_d, callback) =>
    callback({ responseHeaders: { ..._d.responseHeaders, 'Content-Security-Policy': [RENDERER_CSP] } }));
  win.once('ready-to-show', () => { win.show(); win.restore(); win.focus(); });
  await win.loadFile(path.join(__dirname, '../renderer/index.html'));
  if (state.maximized) win.maximize();
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.webContents.on('will-redirect', e => e.preventDefault());
  win.webContents.on('console-message', (_e, level, message, line, source) => {
    if (level >= 2) console.error(`[renderer] ${message} (${source}:${line})`);
  });
  let persistTimer: NodeJS.Timeout;
  const persist = () => {
    clearTimeout(persistTimer);
    persistTimer = setTimeout(async () => {
      if (win.isDestroyed() || win.isMaximized()) return;
      const b = win.getBounds();
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, JSON.stringify(b), 'utf8');
    }, 400);
  };
  win.on('resize', persist);
  win.on('move', persist);
  return win;
}
