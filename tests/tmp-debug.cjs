const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const projectRoot = path.join(__dirname, '..');
const electron = path.join(projectRoot, 'node_modules', 'electron', 'dist', 'electron.exe');
const port = 9334;
const env = { ...process.env }; delete env.ELECTRON_RUN_AS_NODE;
const child = spawn(electron, [projectRoot, `--remote-debugging-port=${port}`], { cwd: projectRoot, env, stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const out = []; const log = s => { out.push(s); console.log(s); };
  try {
    let page;
    for (let i = 0; i < 40; i++) {
      try { const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); page = list.find(t => t.type === 'page'); if (page) break; } catch { }
      await sleep(500);
    }
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    let id = 0; const pending = new Map();
    ws.addEventListener('message', ev => {
      const m = JSON.parse(ev.data);
      if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
      else if (m.method === 'Runtime.consoleAPICalled') log('CONSOLE ' + m.params.type + ': ' + m.params.args.map(a => a.value || a.description).join(' '));
      else if (m.method === 'Runtime.exceptionThrown') log('EXCEPTION: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
    });
    await new Promise((r, j) => { ws.addEventListener('open', r); ws.addEventListener('error', j); });
    const send = (method, params = {}) => new Promise(res => { const n = ++id; pending.set(n, res); ws.send(JSON.stringify({ id: n, method, params })); });
    const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) return 'EXC: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text); return r.result?.result?.value; };
    await send('Runtime.enable'); await send('Log.enable');
    await sleep(1500);
    log('R src: ' + await ev('R.toString().slice(0,120)'));
    log('gst: ' + await ev('JSON.stringify(gst)'));
    log('keyInfo: ' + await ev('JSON.stringify(keyInfo)'));
    log('G: ' + await ev('JSON.stringify(G)'));
    log('keys bridge: ' + await ev('typeof window.__flintKeys'));
    await ev(`document.querySelector('#nvl [data-v="settings"]').click()`);
    await sleep(700);
    log('before status: ' + await ev('document.querySelector("#v-settings #gs")?.textContent'));
    log('before stored: ' + await ev('document.querySelector("#v-settings #gks")?.textContent'));
    log('gst after open: ' + await ev('JSON.stringify(gst)'));
    log('keyInfo after open: ' + await ev('JSON.stringify(keyInfo)'));
    await ev(`document.querySelector('#v-settings #gk').value='gsk_debug1234567890abcdefghij'`);
    log('save result: ' + await ev('window.__flintKeys.save().then(x=>"resolved:"+JSON.stringify(x)).catch(e=>"rejected:"+e.message)'));
    log('after status: ' + await ev('document.querySelector("#v-settings #gs")?.textContent'));
    log('after stored: ' + await ev('document.querySelector("#v-settings #gks")?.textContent'));
    log('gst after save: ' + await ev('JSON.stringify(gst)'));
    log('keyInfo after save: ' + await ev('JSON.stringify(keyInfo)'));
    log('desktopKeyState: ' + await ev('JSON.stringify(window.desktopKeyState&&window.desktopKeyState())'));
    ws.close();
  } catch (e) { log('ERROR ' + (e.stack || e.message)); }
  finally {
    try { require('node:child_process').execSync(`taskkill /pid ${child.pid} /t /f`, { stdio: 'ignore' }); } catch { }
    fs.writeFileSync(path.join(os.tmpdir(), 'flint-tmp-debug.txt'), out.join('\n'), 'utf8');
  }
})();
