const { spawn } = require('node:child_process');
const path = require('node:path');
const projectRoot = path.join(__dirname, '..');
const electron = path.join(projectRoot, 'node_modules', 'electron', 'dist', 'electron.exe');
const port = 9343;
const env = { ...process.env }; delete env.ELECTRON_RUN_AS_NODE;
const child = spawn(electron, [projectRoot, `--remote-debugging-port=${port}`], { cwd: projectRoot, env, stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const log = s => console.log(s);
  try {
    let page;
    for (let i = 0; i < 40; i++) { try { const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); page = list.find(t => t.type === 'page'); if (page) break; } catch { } await sleep(500); }
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    let id = 0; const pending = new Map();
    ws.addEventListener('message', ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') log('EXC: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text)); });
    await new Promise((r, j) => { ws.addEventListener('open', r); ws.addEventListener('error', j); });
    const send = (method, params = {}) => new Promise(res => { const n = ++id; pending.set(n, res); ws.send(JSON.stringify({ id: n, method, params })); });
    const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) return 'EXC: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text); return r.result?.result?.value; };
    await send('Runtime.enable'); await sleep(1500);
    const t0 = Date.now();
    await ev(`document.querySelector('#nvl [data-v="monitor"]').click()`);
    for (let i = 1; i <= 15; i++) {
      await sleep(1000);
      const s = await ev(`({t:Math.round(performance.now()),view:S.view,info:!!S.info,procs:(S.processes||[]).length,text:document.querySelector('#v-monitor').innerText.length,first:document.querySelector('#v-monitor').innerText.slice(0,80),toast:document.querySelector('#toast').innerText})`);
      log(`t+${Date.now() - t0}ms ${JSON.stringify(s)}`);
      if (s.info) break;
    }
    log('direct timing: ' + await ev(`(async()=>{const t=performance.now();const [a,b]=await Promise.all([window.flint.getSystemInfo(),window.flint.listProcesses()]);return {ms:Math.round(performance.now()-t),info:a.output.length,procs:JSON.parse(b.output).length}})()`));
    ws.close();
  } catch (e) { log('ERROR ' + (e.stack || e.message)); }
  finally { try { require('node:child_process').execSync(`taskkill /pid ${child.pid} /t /f`, { stdio: 'ignore' }); } catch { } }
})();
