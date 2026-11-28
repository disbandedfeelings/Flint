const { spawn } = require('node:child_process');
const path = require('node:path');
const projectRoot = path.join(__dirname, '..');
const electron = path.join(projectRoot, 'node_modules', 'electron', 'dist', 'electron.exe');
const port = 9345;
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
    await ev(`document.querySelector('#nvl [data-v="settings"]').click()`);
    await sleep(3000);
    log('initial: ' + JSON.stringify(await ev('window.flint.getConfig()')));
    log('pmode select: ' + await ev(`(()=>{const s=document.querySelector('#pmode');s.value='ask-every-time';s.dispatchEvent(new Event('change',{bubbles:true}));return s.value})()`));
    await sleep(1500);
    log('after ask-every-time: ' + JSON.stringify(await ev('window.flint.getConfig()')));
    log('pmode back: ' + await ev(`(()=>{const s=document.querySelector('#pmode');s.value='ask-risky';s.dispatchEvent(new Event('change',{bubbles:true}));return s.value})()`));
    await sleep(1500);
    log('after ask-risky: ' + JSON.stringify(await ev('window.flint.getConfig()')));
    log('model change: ' + await ev(`(()=>{const s=document.querySelector('#gm');s.value='llama-3.1-8b-instant';s.dispatchEvent(new Event('change',{bubbles:true}));return s.value})()`));
    await sleep(1500);
    log('after model: ' + JSON.stringify(await ev('window.flint.getConfig()')));
    log('model restore: ' + await ev(`(()=>{const s=document.querySelector('#gm');s.value='llama-3.3-70b-versatile';s.dispatchEvent(new Event('change',{bubbles:true}));return s.value})()`));
    await sleep(1500);
    log('after restore: ' + JSON.stringify(await ev('window.flint.getConfig()')));
    log('autolaunch on: ' + await ev(`(()=>{const c=document.querySelector('#autolaunch');c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}));return c.checked})()`));
    await sleep(1000);
    log('config auto on: ' + JSON.stringify(await ev('window.flint.getConfig()')));
    log('autolaunch off: ' + await ev(`(()=>{const c=document.querySelector('#autolaunch');c.checked=false;c.dispatchEvent(new Event('change',{bubbles:true}));return c.checked})()`));
    await sleep(1000);
    log('config auto off: ' + JSON.stringify(await ev('window.flint.getConfig()')));
    log('badge forced: ' + await ev(`(desktopConfig={...desktopConfig,fullTrust:true,permissionMode:'full-trust'},window.__flintSyncTrust(),JSON.stringify({hidden:document.querySelector('#ftb').hidden,text:document.querySelector('#ftb').textContent}))`));
    log('badge reset: ' + await ev(`(desktopConfig={...desktopConfig,fullTrust:false,permissionMode:'ask-risky'},window.__flintSyncTrust(),JSON.stringify({hidden:document.querySelector('#ftb').hidden}))`));
    ws.close();
  } catch (e) { log('ERROR ' + (e.stack || e.message)); }
  finally { try { require('node:child_process').execSync(`taskkill /pid ${child.pid} /t /f`, { stdio: 'ignore' }); } catch { } }
})();
