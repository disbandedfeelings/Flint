const { spawn, execFileSync } = require('node:child_process');
const path = require('node:path');
const projectRoot = path.join(__dirname, '..');
const electron = path.join(projectRoot, 'node_modules', 'electron', 'dist', 'electron.exe');
const port = 9346;
const env = { ...process.env }; delete env.ELECTRON_RUN_AS_NODE;
const child = spawn(electron, [projectRoot, `--remote-debugging-port=${port}`], { cwd: projectRoot, env, stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ps = script => { try { return execFileSync('powershell.exe', ['-NoProfile', '-Command', script], { encoding: 'utf8', timeout: 15000 }); } catch (e) { return 'PSERR ' + (e.stdout || e.message); } };
(async () => {
  const log = s => console.log(s);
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
    log('config before: ' + JSON.stringify(await ev('window.flint.getConfig()')));
    log('trigger: ' + await ev(`(window.__ftP=window.flint.confirmFullTrust(),'pending')`));
    await sleep(1500);
    log('titles:\n' + ps(`Get-Process | Where-Object {$_.MainWindowTitle} | Select-Object ProcessName,Id,MainWindowTitle | Format-Table -AutoSize | Out-String -Width 200`));
    log('activate: ' + ps(`Add-Type -AssemblyName System.Windows.Forms; $ws=New-Object -ComObject WScript.Shell; $ok=$ws.AppActivate('Enable Full trust?'); Start-Sleep -Milliseconds 500; if($ok){[System.Windows.Forms.SendKeys]::SendWait('{ENTER}')}; "activated=$ok"`));
    await sleep(1500);
    log('result after enter: ' + await ev(`window.__ftP.then(v=>window.__ftR=v); 'waited'`));
    await sleep(700);
    log('ftR: ' + await ev('window.__ftR'));
    log('config cancel: ' + JSON.stringify(await ev('window.flint.getConfig()')));
    log('trigger2: ' + await ev(`(window.__ftR='unset',window.__ftP=window.flint.confirmFullTrust(),'pending')`));
    await sleep(1200);
    log('titles2:\n' + ps(`Get-Process | Where-Object {$_.MainWindowTitle} | Select-Object ProcessName,Id,MainWindowTitle | Format-Table -AutoSize | Out-String -Width 200`));
    log('activate tab-enter: ' + ps(`Add-Type -AssemblyName System.Windows.Forms; $ws=New-Object -ComObject WScript.Shell; $ok=$ws.AppActivate('Enable Full trust?'); Start-Sleep -Milliseconds 500; if($ok){[System.Windows.Forms.SendKeys]::SendWait('{TAB}{ENTER}')}; "activated=$ok"`));
    await sleep(1500);
    await ev(`window.__ftP.then(v=>window.__ftR=v); 'waited'`);
    await sleep(700);
    log('ftR2: ' + await ev('window.__ftR'));
    log('config enable: ' + JSON.stringify(await ev('window.flint.getConfig()')));
    log('badge: ' + await ev(`JSON.stringify({hidden:document.querySelector('#ftb').hidden,text:document.querySelector('#ftb').textContent})`));
    log('reset: ' + JSON.stringify(await ev(`window.flint.setPermissionMode('ask-risky')`)));
    ws.close();
  } catch (e) { log('ERROR ' + (e.stack || e.message)); }
  finally { try { require('node:child_process').execSync(`taskkill /pid ${child.pid} /t /f`, { stdio: 'ignore' }); } catch { } }
})();
