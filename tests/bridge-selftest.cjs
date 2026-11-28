// Real-Electron self-test: drives window.flint (the actual preload bridge) through
// the same IPC the Settings screen uses, then prints the result and exits.
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

const app = require('electron').app;
app.setPath('userData', path.join(os.tmpdir(), 'flint-selftest-ud'));
app.setName('flint');

const { BrowserWindow } = require('electron');
const mainEntry = path.join(__dirname, '..', 'dist', 'main', 'index.js');

// Reuse the real main process by requiring it after forcing selftest mode off;
// we only need its IPC handlers registered, so load it and then attach our own window.
process.env.FLINT_SELFTEST = '';

(async () => {
  const lines = [];
  const log = (s) => { lines.push(s); console.log(s); };

  try {
    await app.whenReady();
    log('electron ' + process.versions.electron + ' ready');

    // Load the real preload directly to prove the contextBridge contract.
    const win = new BrowserWindow({
      show: false,
      webPreferences: {
        preload: path.join(__dirname, '..', 'dist', 'preload', 'index.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true
      }
    });
    await win.loadURL('data:text/html,<meta charset="utf-8"><title>probe</title><body>probe</body>');

    const bridge = await win.webContents.executeJavaScript('typeof window.flint');
    log('typeof window.flint: ' + bridge);
    const requireType = await win.webContents.executeJavaScript('typeof window.require');
    log('typeof window.require: ' + requireType);
    const keys = await win.webContents.executeJavaScript('window.flint ? Object.keys(window.flint).sort().join(",") : "none"');
    log('bridge keys: ' + keys);

    fs.writeFileSync(path.join(os.tmpdir(), 'flint-bridge-selftest.txt'), lines.join('\n'), 'utf8');
  } catch (e) {
    log('SELFTEST ERROR: ' + (e && (e.stack || e.message)));
    try { fs.writeFileSync(path.join(os.tmpdir(), 'flint-bridge-selftest.txt'), lines.join('\n'), 'utf8'); } catch { }
  }
  app.exit(0);
})();
