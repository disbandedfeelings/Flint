const { spawn } = require('node:child_process');
const path = require('node:path');
const projectRoot = path.join(__dirname, '..');
const electron = path.join(projectRoot, 'node_modules', 'electron', 'dist', 'electron.exe');
const port = 9342;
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
    log('internals: ' + await ev('Object.keys(window.__flintInternals||{}).join(",")'));
    log('monitor type: ' + await ev('typeof window.__flintInternals?.monitor'));
    log('call internals.monitor: ' + await ev(`window.__flintInternals.monitor().then(()=>'resolved').catch(e=>'rejected: '+e.message)`));
    log('after monitor: ' + JSON.stringify(await ev(`({info:!!S.info,procs:(S.processes||[]).length,text:document.querySelector('#v-monitor').innerText.slice(0,180)})`)));
    log('call go: ' + await ev(`(document.querySelector('#nvl [data-v="apps"]').click(),'clicked')`));
    await sleep(3000);
    log('apps after native click: ' + JSON.stringify(await ev(`({view:S.view,cards:document.querySelectorAll('#v-apps .pn.ap').length,text:document.querySelector('#v-apps').innerText.slice(0,120)})`)));
    log('call internals.go apps: ' + await ev(`window.__flintInternals.go('apps')`));
    await sleep(3000);
    log('apps after internals.go: ' + JSON.stringify(await ev(`({view:S.view,cards:document.querySelectorAll('#v-apps .pn.ap').length,text:document.querySelector('#v-apps').innerText.slice(0,120)})`)));
    ws.close();
  } catch (e) { log('ERROR ' + (e.stack || e.message)); }
  finally { try { require('node:child_process').execSync(`taskkill /pid ${child.pid} /t /f`, { stdio: 'ignore' }); } catch { } }
})();
