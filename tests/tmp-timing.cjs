const { spawn } = require('node:child_process');
const path = require('node:path');
const projectRoot = path.join(__dirname, '..');
const electron = path.join(projectRoot, 'node_modules', 'electron', 'dist', 'electron.exe');
const port = 9344;
const env = { ...process.env }; delete env.ELECTRON_RUN_AS_NODE;
const child = spawn(electron, [projectRoot, `--remote-debugging-port=${port}`], { cwd: projectRoot, env, stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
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
    console.log('info: ' + await ev(`(async()=>{const t=performance.now();const a=await window.flint.getSystemInfo();return JSON.stringify({ms:Math.round(performance.now()-t),ok:a.ok,len:a.output.length})})()`));
    console.log('procs: ' + await ev(`(async()=>{const t=performance.now();const a=await window.flint.listProcesses();return JSON.stringify({ms:Math.round(performance.now()-t),ok:a.ok,len:a.output.length,count:JSON.parse(a.output).length})})()`));
    console.log('info2: ' + await ev(`(async()=>{const t=performance.now();const a=await window.flint.getSystemInfo();return JSON.stringify({ms:Math.round(performance.now()-t),ok:a.ok,len:a.output.length})})()`));
    console.log('procs2: ' + await ev(`(async()=>{const t=performance.now();const a=await window.flint.listProcesses();return JSON.stringify({ms:Math.round(performance.now()-t),ok:a.ok,len:a.output.length,count:JSON.parse(a.output).length})})()`));
    ws.close();
  } catch (e) { console.log('ERROR ' + e.message); }
  finally { try { require('node:child_process').execSync(`taskkill /pid ${child.pid} /t /f`, { stdio: 'ignore' }); } catch { } }
})();
