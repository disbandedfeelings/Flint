const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const projectRoot = path.join(__dirname, '..');
const electron = path.join(projectRoot, 'node_modules', 'electron', 'dist', 'electron.exe');
const port = 9337;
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
    ws.addEventListener('message', ev => {
      const m = JSON.parse(ev.data);
      if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
      else if (m.method === 'Runtime.exceptionThrown') log('EXCEPTION: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
      else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') log('CONSOLE ERROR: ' + m.params.args.map(a => a.value || a.description).join(' '));
    });
    await new Promise((r, j) => { ws.addEventListener('open', r); ws.addEventListener('error', j); });
    const send = (method, params = {}) => new Promise(res => { const n = ++id; pending.set(n, res); ws.send(JSON.stringify({ id: n, method, params })); });
    const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) return 'EXC: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text); return r.result?.result?.value; };
    const goto = async name => { await ev(`document.querySelector('#nvl [data-v="${name}"]').click()`); await sleep(2500); };
    const text = async sel => (await ev(`document.querySelector(${JSON.stringify(sel)})?.innerText||''`))?.slice(0, 500);
    const shot = async file => { const r = await send('Page.captureScreenshot', { format: 'png' }); if (r.result?.data) fs.writeFileSync(path.join(projectRoot, file), Buffer.from(r.result.data, 'base64')); };
    await send('Runtime.enable'); await send('Page.enable');
    await sleep(1500);
    log('config: ' + JSON.stringify(await ev('window.flint.getConfig()')));
    log('system info real: ' + JSON.stringify(await ev('window.flint.getSystemInfo().then(r=>JSON.parse(r.output)).then(x=>({cpu:x.cpu?.brand,cores:x.cpu?.cores,load:x.load?.currentLoad,memTotal:x.mem?.total,gpu:x.gpu?.controllers?.map(g=>g.model),disk:x.disk?.length,net:x.network?.length}))')));
    log('process count: ' + await ev('window.flint.listProcesses().then(r=>JSON.parse(r.output).length)'));
    await goto('monitor');
    log('monitor text: ' + await text('#v-monitor'));
    await shot('flint-monitor.png');
    await goto('apps');
    log('apps text: ' + await text('#v-apps'));
    log('apps cards: ' + await ev(`document.querySelectorAll('#v-apps .pn.ap').length`));
    await goto('files');
    log('files text: ' + await text('#v-files'));
    await goto('history');
    log('history text: ' + await text('#v-history'));
    await goto('control');
    log('control preview: ' + await ev(`document.querySelector('#screenshot-preview img')?.src.slice(0,30)+'...len='+document.querySelector('#screenshot-preview img')?.src.length`));
    await shot('flint-control.png');
    await ev('window.flint.setPermissionMode("ask-risky")');
    log('badge normal hidden: ' + await ev(`document.querySelector('#ftb')?.hidden`));
    log('badge forced: ' + await ev(`(desktopConfig={...desktopConfig,fullTrust:true,permissionMode:'full-trust'},window.__flintSyncTrust(),({hidden:document.querySelector('#ftb').hidden,text:document.querySelector('#ftb').textContent}))`));
    await ev(`(desktopConfig={...desktopConfig,fullTrust:false,permissionMode:'ask-risky'},window.__flintSyncTrust())`);
    await goto('settings');
    log('settings text: ' + await text('#v-settings'));
    await shot('flint-settings.png');
    ws.close();
  } catch (e) { log('ERROR ' + (e.stack || e.message)); }
  finally {
    try { require('node:child_process').execSync(`taskkill /pid ${child.pid} /t /f`, { stdio: 'ignore' }); } catch { }
    fs.writeFileSync(path.join(process.env.TEMP || '.', 'flint-views-test.txt'), out.join('\n'), 'utf8');
  }
})();
