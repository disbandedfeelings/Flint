const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const projectRoot = path.join(__dirname, '..');
const electron = path.join(projectRoot, 'node_modules', 'electron', 'dist', 'electron.exe');
const port = 9336;
const env = { ...process.env }; delete env.ELECTRON_RUN_AS_NODE;
const child = spawn(electron, [projectRoot, `--remote-debugging-port=${port}`], { cwd: projectRoot, env, stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const out = []; const log = s => { out.push(s); console.log(s); };
  try {
    let page;
    for (let i = 0; i < 40; i++) { try { const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); page = list.find(t => t.type === 'page'); if (page) break; } catch { } await sleep(500); }
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    let id = 0; const pending = new Map();
    ws.addEventListener('message', ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
    await new Promise((r, j) => { ws.addEventListener('open', r); ws.addEventListener('error', j); });
    const send = (method, params = {}) => new Promise(res => { const n = ++id; pending.set(n, res); ws.send(JSON.stringify({ id: n, method, params })); });
    const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) return 'EXC: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text); return r.result?.result?.value; };
    await send('Runtime.enable'); await sleep(1500);
    await ev(`document.querySelector('#nvl [data-v="settings"]').click()`);
    await sleep(2000);
    log('settings view visible: ' + await ev(`!!document.querySelector('#v-settings #gk')`));
    log('initial status: ' + await ev('document.querySelector("#v-settings #gs")?.textContent'));
    log('initial stored: ' + await ev('document.querySelector("#v-settings #gks")?.textContent'));
    log('initial model options: ' + await ev('document.querySelectorAll("#v-settings #gm option").length'));
    await ev(`document.querySelector('#v-settings #gk').value='gsk_testKey1234567890abcdefghijklmnop'`);
    await ev(`document.querySelector('#v-settings [data-a="gsv"]').click()`);
    await sleep(3500);
    log('after save status: ' + await ev('document.querySelector("#v-settings #gs")?.textContent'));
    log('after save stored: ' + await ev('document.querySelector("#v-settings #gks")?.textContent'));
    log('after save keyInfo: ' + JSON.stringify(await ev('keyInfo')));
    log('after save model options: ' + await ev('document.querySelectorAll("#v-settings #gm option").length'));
    log('after save input cleared: ' + JSON.stringify(await ev('document.querySelector("#v-settings #gk")?.value')));
    await ev(`document.querySelector('#v-settings [data-a="gtest"]').click()`);
    await sleep(2000);
    log('after test status: ' + await ev('document.querySelector("#v-settings #gs")?.textContent'));
    await ev(`document.querySelector('#v-settings [data-a="gdel"]').click()`);
    await sleep(1200);
    log('after remove status: ' + await ev('document.querySelector("#v-settings #gs")?.textContent'));
    log('after remove stored: ' + await ev('document.querySelector("#v-settings #gks")?.textContent'));
    log('after remove keyStatus: ' + JSON.stringify(await ev('window.flint.getKeyStatus()')));
    log('reset mode: ' + JSON.stringify(await ev(`window.flint.setPermissionMode('ask-risky')`)));
    ws.close();
  } catch (e) { log('ERROR ' + (e.stack || e.message)); }
  finally {
    try { require('node:child_process').execSync(`taskkill /pid ${child.pid} /t /f`, { stdio: 'ignore' }); } catch { }
    fs.writeFileSync(path.join(os.tmpdir(), 'flint-settings-test.txt'), out.join('\n'), 'utf8');
  }
})();
