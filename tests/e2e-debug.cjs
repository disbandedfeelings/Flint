const { spawn } = require('node:child_process');
const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');

const projectRoot = path.join(__dirname, '..');
const electron = path.join(projectRoot, 'node_modules', 'electron', 'dist', 'electron.exe');
const port = 9334;
const env = { ...process.env }; delete env.ELECTRON_RUN_AS_NODE;
const child = spawn(electron, [projectRoot, `--remote-debugging-port=${port}`], { cwd: projectRoot, env, stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const out = [];
  const log = s => { out.push(s); console.log(s); };
  try {
    let page;
    for (let i = 0; i < 40; i++) {
      try {
        const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
        page = list.find(t => t.type === 'page');
        if (page) break;
      } catch { }
      await sleep(500);
    }
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    let id = 0; const pending = new Map();
    ws.addEventListener('message', ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
    await new Promise((r, j) => { ws.addEventListener('open', r); ws.addEventListener('error', j); });
    const send = (method, params = {}) => new Promise(res => { const n = ++id; pending.set(n, res); ws.send(JSON.stringify({ id: n, method, params })); });
    const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); return r.result?.exceptionDetails ? 'EXC: ' + r.result.exceptionDetails.text : r.result?.result?.value; };

    await sleep(1500);
    log('scripts: ' + JSON.stringify(await ev('[...document.scripts].map(s=>s.src.split("/").pop()||"inline")')));
    log('A keys: ' + await ev('Object.keys(A).join(",")'));
    log('has gsv:', await ev('typeof A.gsv'));
    log('setS type: ' + await ev('typeof setS'));
    log('gstat type: ' + await ev('typeof gstat'));
    log('keyInfo present: ' + await ev('typeof keyInfo'));
    log('R type: ' + await ev('typeof R'));

    // Try calling the action directly the way the button does.
    await ev(`document.querySelector('#nvl [data-v="settings"]').click()`);
    await sleep(500);
    log('settings html has gk: ' + await ev('!!document.querySelector("#v-settings #gk")'));
    const res = await ev(`(async () => {
      try {
        document.querySelector('#v-settings #gk').value = 'gsk_debug1234567890abcdefghij';
        await A.gsv();
        return 'status=' + document.querySelector('#v-settings #gs').textContent + ' | stored=' + document.querySelector('#v-settings #gks').textContent;
      } catch (e) { return 'ERR ' + e.message; }
    })()`);
    log('direct A.gsv: ' + res);
    await sleep(4000);
    log('after wait status: ' + await ev('document.querySelector("#v-settings #gs")?.textContent'));
    ws.close();
  } catch (e) {
    log('ERROR ' + (e.stack || e.message));
  } finally {
    try { require('node:child_process').execSync(`taskkill /pid ${child.pid} /t /f`, { stdio: 'ignore' }); } catch { }
    fs.writeFileSync(path.join(os.tmpdir(), 'flint-e2e-debug.txt'), out.join('\n'), 'utf8');
  }
})();
