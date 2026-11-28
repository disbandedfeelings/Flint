const { spawn } = require('node:child_process');
const path = require('node:path');
const projectRoot = path.join(__dirname, '..');
const electron = path.join(projectRoot, 'node_modules', 'electron', 'dist', 'electron.exe');
const port = 9339;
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
    ws.addEventListener('message', ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') log('EXC: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text)); else if (m.method === 'Runtime.consoleAPICalled') log('CONSOLE ' + m.params.type + ': ' + m.params.args.map(a => a.value || a.description).join(' ')); });
    await new Promise((r, j) => { ws.addEventListener('open', r); ws.addEventListener('error', j); });
    const send = (method, params = {}) => new Promise(res => { const n = ++id; pending.set(n, res); ws.send(JSON.stringify({ id: n, method, params })); });
    const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) return 'EXC: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text); return r.result?.result?.value; };
    await send('Runtime.enable'); await sleep(1500);
    log('direct raw: ' + JSON.stringify(await ev(`window.flint.getSystemInfo().then(r=>({ok:r.ok,len:r.output.length,start:r.output.slice(0,80)}))`)));
    log('direct procs: ' + JSON.stringify(await ev(`window.flint.listProcesses().then(r=>({ok:r.ok,len:r.output.length,start:r.output.slice(0,80)}))`)));
    await ev(`document.querySelector('#nvl [data-v="monitor"]').click()`);
    await sleep(5000);
    log('S.info: ' + JSON.stringify(await ev(`({info:!!S.info,type:typeof S.info,procs:(S.processes||[]).length,view:S.view,toast:document.querySelector('#toast').innerText,monitorText:document.querySelector('#v-monitor').innerText.slice(0,120)})`)));
    log('manual: ' + JSON.stringify(await ev(`window.flint.getSystemInfo().then(r=>{S.info=JSON.parse(r.output);return S.info.cpu.brand})`)));
    log('manual render: ' + await ev(`R('monitor'),document.querySelector('#v-monitor').innerText.slice(0,200)`));
    ws.close();
  } catch (e) { log('ERROR ' + (e.stack || e.message)); }
  finally { try { require('node:child_process').execSync(`taskkill /pid ${child.pid} /t /f`, { stdio: 'ignore' }); } catch { } }
})();
