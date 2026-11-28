const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const projectRoot = path.join(__dirname, '..');
const electron = path.join(projectRoot, 'node_modules', 'electron', 'dist', 'electron.exe');
const port = 9338;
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
    const state = async label => log(label + ': ' + JSON.stringify(await ev(`({view:S.view,on:[...document.querySelectorAll('.v.on')].map(x=>x.id),appsDisplay:getComputedStyle(document.querySelector('#v-apps')).display,appsText:document.querySelector('#v-apps').innerText.length,appsCards:document.querySelectorAll('#v-apps .pn.ap').length,info:!!S.info,proc:(S.processes||[]).length,files:(S.files||[]).length,folder:state.folder,undo:state.undo,chats:state.chats.length,workflows:state.workflows.length})`)));
    await state('initial');
    await ev(`document.querySelector('#nvl [data-v="monitor"]').click()`);
    await sleep(6000);
    await state('monitor 6s');
    log('monitor innerText: ' + JSON.stringify(await ev(`document.querySelector('#v-monitor').innerText.slice(0,300)`)));
    await ev(`document.querySelector('#nvl [data-v="apps"]').click()`);
    await sleep(6000);
    await state('apps 6s');
    await ev(`document.querySelector('#nvl [data-v="files"]').click()`);
    await sleep(6000);
    await state('files 6s');
    await ev(`document.querySelector('#nvl [data-v="settings"]').click()`);
    await sleep(6000);
    await state('settings 6s');
    log('settings innerText: ' + JSON.stringify(await ev(`document.querySelector('#v-settings').innerText.slice(0,500)`)));
    ws.close();
  } catch (e) { log('ERROR ' + (e.stack || e.message)); }
  finally { try { require('node:child_process').execSync(`taskkill /pid ${child.pid} /t /f`, { stdio: 'ignore' }); } catch { } }
})();
