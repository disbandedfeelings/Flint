// End-to-end: launches the real app with remote debugging, opens Settings,
// types a key, clicks the real Save button, and reports the real IPC result.
const { spawn } = require('node:child_process');
const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');

const electron = path.join(__dirname, '..', 'node_modules', 'electron', 'dist', 'electron.exe');
const port = 9333;

const projectRoot = path.join(__dirname, '..');
const child = spawn(electron, [projectRoot, `--remote-debugging-port=${port}`], {
  cwd: projectRoot,
  env: (() => { const e = { ...process.env }; delete e.ELECTRON_RUN_AS_NODE; return e; })(),
  stdio: ['ignore', 'pipe', 'pipe'],
  windowsHide: false
});
let childLog = '';
child.stdout.on('data', d => { childLog += d.toString(); });
child.stderr.on('data', d => { childLog += d.toString(); });
child.on('exit', (code, signal) => { childLog += `\n[child exited code=${code} signal=${signal}]\n`; });

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function targets() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await res.json();
      const page = list.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page;
    } catch { }
    await sleep(500);
  }
  throw new Error('Flint window never exposed a debugging target');
}

(async () => {
  const out = [];
  const log = s => { out.push(s); console.log(s); };
  try {
    const target = await targets();
    log('target: ' + target.title);

    const ws = new WebSocket(target.webSocketDebuggerUrl);
    let id = 0;
    const pending = new Map();
    ws.addEventListener('message', ev => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    });
    await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
    const send = (method, params = {}) => new Promise(res => { const n = ++id; pending.set(n, res); ws.send(JSON.stringify({ id: n, method, params })); });
    const evaluate = async expr => {
      const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.text + ' ' + (r.result.exceptionDetails.exception?.description || ''));
      return r.result?.result?.value;
    };

    await sleep(1500);
    log('bridge: ' + await evaluate('typeof window.flint'));
    log('bridge keys: ' + await evaluate('Object.keys(window.flint).length + " methods"'));
    log('integrated: ' + await evaluate('!!document.querySelector(\'[data-a="gsv"]\')'));

    // Open Settings through the real nav.
    await evaluate(`document.querySelector('#nvl [data-v="settings"]').click()`);
    await sleep(700);
    log('settings open: ' + await evaluate('!!document.querySelector("#v-settings #gk")'));

    const statusBefore = await evaluate('document.querySelector("#v-settings #gs")?.textContent');
    log('status before: ' + statusBefore);

    // Fill a syntactically valid but non-existent Groq key and click the real Save.
    await evaluate(`
      (() => {
        const el = document.querySelector('#v-settings #gk');
        el.value = 'gsk_e2etestkey1234567890abcdefghij';
        el.dispatchEvent(new Event('input', { bubbles: true }));
        document.querySelector('#v-settings [data-a="gsv"]').click();
        return true;
      })()
    `);
    await sleep(6000);

    log('status after save: ' + await evaluate('document.querySelector("#v-settings #gs")?.textContent'));
    log('stored line: ' + await evaluate('document.querySelector("#v-settings #gks")?.textContent'));

    const storePath = path.join(process.env.APPDATA || '', 'flint', 'flint.json');
    const found = fs.existsSync(storePath) ? storePath : null;
    log('settings file: ' + (found || 'NOT FOUND'));
    if (found) {
      const data = JSON.parse(fs.readFileSync(found, 'utf8'));
      log('apiKey stored: ' + (typeof data.apiKey === 'string' && data.apiKey.length > 40));
      log('apiKey is encrypted blob: ' + (typeof data.apiKey === 'string' && !data.apiKey.includes('gsk_')));
    }
    const groqLog = path.join(path.dirname(found || storePath), 'groq.log');
    if (fs.existsSync(groqLog)) log('groq.log: ' + fs.readFileSync(groqLog, 'utf8').trim().split('\n').slice(-3).join(' | '));

    ws.close();
  } catch (e) {
    log('E2E ERROR: ' + (e.stack || e.message));
  } finally {
    child.kill();
    await sleep(500);
    try { require('node:child_process').execSync(`taskkill /pid ${child.pid} /t /f`, { stdio: 'ignore' }); } catch { }
    fs.writeFileSync(path.join(os.tmpdir(), 'flint-e2e-key.txt'), out.join('\n'), 'utf8');
    fs.writeFileSync(path.join(os.tmpdir(), 'flint-e2e-child.log'), childLog, 'utf8');
  }
})();
