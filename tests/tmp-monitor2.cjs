const { spawn } = require('node:child_process');
const path = require('node:path');
const projectRoot = path.join(__dirname, '..');
const electron = path.join(projectRoot, 'node_modules', 'electron', 'dist', 'electron.exe');
const port = 9340;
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
    log('identity: ' + await ev(`A.go===go`));
    log('toast: ' + JSON.stringify(await ev(`document.querySelector('#toast').innerText`)));
    await ev(`window.__mlog=[];const g=window.flint.getSystemInfo,p=window.flint.listProcesses;window.flint.getSystemInfo=async()=>{try{const r=await g();window.__mlog.push('info ok '+r.output.length);return r}catch(e){window.__mlog.push('info fail '+e.message);throw e}};window.flint.listProcesses=async()=>{try{const r=await p();window.__mlog.push('procs ok '+r.output.length);return r}catch(e){window.__mlog.push('procs fail '+e.message);throw e}}`);
    await ev(`document.querySelector('#nvl [data-v="monitor"]').click()`);
    await sleep(4000);
    log('after click: ' + JSON.stringify(await ev(`({view:S.view,info:!!S.info,procs:(S.processes||[]).length,log:window.__mlog,toast:document.querySelector('#toast').innerText,text:document.querySelector('#v-monitor').innerText.slice(0,140)})`)));
    await ev(`A.go('monitor')`);
    await sleep(4000);
    log('after A.go: ' + JSON.stringify(await ev(`({view:S.view,info:!!S.info,procs:(S.processes||[]).length,log:window.__mlog,toast:document.querySelector('#toast').innerText,text:document.querySelector('#v-monitor').innerText.slice(0,140)})`)));
    ws.close();
  } catch (e) { log('ERROR ' + (e.stack || e.message)); }
  finally { try { require('node:child_process').execSync(`taskkill /pid ${child.pid} /t /f`, { stdio: 'ignore' }); } catch { } }
})();
