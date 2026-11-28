import { app, BrowserWindow, globalShortcut, Menu, nativeImage, Tray, session } from 'electron';
import path from 'node:path';
import fs from 'node:fs/promises';
import { SecurityRuntime, registerIpc, primeHardwareCache } from './security';
import { Agent } from './agent';
import { LocalData } from './data';
import { Scheduler } from './scheduler';
import { ChannelRegistry } from './ipc-registry';
import { registerAppIpc } from './app-ipc';
import { INVOKE_CHANNELS } from '../shared/channels';
const gotLock=app.requestSingleInstanceLock();
// If this process was started with ELECTRON_RUN_AS_NODE=1 (common when launched from an
// editor/CI shell that exported it), Electron behaves as plain Node and `electron.app` is
// undefined. Relaunch ourselves as a real Electron app so the desktop UI still opens.
if (!process.versions.electron) {
  const { spawn } = require('node:child_process');
  const electronBin = process.env.ELECTRON_OVERRIDE_DIST_PATH
    ? require('node:path').join(process.env.ELECTRON_OVERRIDE_DIST_PATH, 'electron.exe')
    : null;
  if (process.env.ELECTRON_RUN_AS_NODE === '1' && electronBin) {
    const env = { ...process.env };
    delete env.ELECTRON_RUN_AS_NODE;
    spawn(electronBin, [process.argv[1], ...process.argv.slice(2)], { env, detached: true, stdio: 'ignore' }).unref();
    process.exit(0);
  }
  console.error('[Flint] Electron APIs are unavailable (ELECTRON_RUN_AS_NODE=1). Launch the app via "npm start" or the installed Flint shortcut.');
  process.exit(1);
}

let quitRequested=false;
if(!gotLock){app.quit()}else{
 let win:BrowserWindow|null=null,tray:Tray|null=null,agent:Agent|null=null,scheduler:Scheduler|null=null;
 const runtime=new SecurityRuntime(()=>win),data=new LocalData();
 const show=()=>{if(!win||win.isDestroyed())return;win.show();win.restore();win.focus()};
 const toggle=()=>win?.isVisible()?win.hide():show();
 const icon=nativeImage.createFromDataURL('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAFElEQVR42mP8z8Dwn4ECwESJgUkBAMmLAQH4jz4oAAAAAElFTkSuQmCC');
 let persistTimer:NodeJS.Timeout;
 const createWindow=async()=>{let state:any={};const file=path.join(app.getPath('userData'),'window-state.json');try{state=JSON.parse(await fs.readFile(file,'utf8'))}catch{}win=new BrowserWindow({width:Math.max(760,state.width||1100),height:Math.max(560,state.height||760),...(Number.isInteger(state.x)?{x:state.x}:{}),...(Number.isInteger(state.y)?{y:state.y}:{}),show:false,backgroundColor:'#030304',icon,webPreferences:{preload:path.join(__dirname,'../preload/index.js'),contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true,allowRunningInsecureContent:false,spellcheck:false}});win.removeMenu();win.webContents.session.webRequest.onHeadersReceived((d,c)=>c({responseHeaders:{...d.responseHeaders,'Content-Security-Policy':["default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; connect-src 'self'; media-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'none'; frame-src 'none';"]}}));win.once('ready-to-show',()=>show());await win.loadFile(path.join(__dirname,'../renderer/index.html'));if(state.maximized)win.maximize();show();win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',(e)=>e.preventDefault());win.webContents.on('will-redirect',(e)=>e.preventDefault());win.webContents.on('console-message',(_e,level,message,line,source)=>{if(level>=2)console.error(`[renderer] ${message} (${source}:${line})`)});const persist=()=>{clearTimeout(persistTimer);persistTimer=setTimeout(async()=>{if(!win||win.isDestroyed()||win.isMaximized())return;const b=win.getBounds();await fs.mkdir(path.dirname(file),{recursive:true});await fs.writeFile(file,JSON.stringify(b),'utf8')},400)};win.on('resize',persist);win.on('move',persist);win.on('close',e=>{if(!quitRequested){e.preventDefault();win?.hide()}});win.on('closed',()=>{win=null});};
 const appNames=async():Promise<string[]>=>{if(process.platform!=='win32')return[];const {execFile}=require('node:child_process');return new Promise(resolve=>execFile('powershell.exe',['-NoProfile','-Command','(Get-StartApps | Select-Object -ExpandProperty Name) -join ", "'],{timeout:10000},(e:any,out:string)=>resolve(e?[]:out.split(/,\s*/).filter(Boolean))))};
 app.on('second-instance',()=>show());
 process.on('uncaughtException',err=>{const line=`[${new Date().toISOString()}] uncaughtException: ${err?.stack||err}\n`;try{require('node:fs').appendFileSync(path.join(app.getPath('userData'),'crash.log'),line)}catch{}console.error(line)});
 process.on('unhandledRejection',err=>{const line=`[${new Date().toISOString()}] unhandledRejection: ${err instanceof Error?err.stack:String(err)}\n`;try{require('node:fs').appendFileSync(path.join(app.getPath('userData'),'crash.log'),line)}catch{}console.error(line)});
 app.whenReady().then(async()=>{
  await runtime.init();
  void primeHardwareCache();
  const registry=new ChannelRegistry();
  registerIpc(runtime,()=>win,registry);
  agent=new Agent(runtime,()=>win,appNames);scheduler=new Scheduler(data,agent,runtime);await scheduler.start();
  registerAppIpc(registry,{runtime,data,agent:()=>agent,scheduler:()=>scheduler,win:()=>win});
  registry.assertComplete(INVOKE_CHANNELS);
  session.defaultSession.setPermissionRequestHandler((wc,permission,callback)=>callback(permission==='media'&&wc===win?.webContents));
  session.defaultSession.setPermissionCheckHandler((wc,permission)=>permission==='media'&&wc===win?.webContents);
  await createWindow();
  tray=new Tray(icon);tray.setToolTip('Flint AI Center');tray.setContextMenu(Menu.buildFromTemplate([{label:'Show Flint',click:show},{label:'Stop current run',click:()=>{void agent?.stop()}},{type:'separator'},{label:'Quit Flint',click:()=>{quitRequested=true;scheduler?.stop();void agent?.stop().finally(()=>app.quit())}}]));tray.on('click',toggle);globalShortcut.register('Control+Alt+Space',toggle);globalShortcut.register('Control+Alt+K',()=>{void agent?.stop();win?.webContents.send('kill-hotkey')});
  app.on('before-quit',event=>{if(!quitRequested){event.preventDefault();quitRequested=true;scheduler?.stop();globalShortcut.unregisterAll();tray?.destroy();void agent?.stop().finally(()=>app.quit())}});
  app.on('window-all-closed',()=>{if(process.platform!=='darwin'&&quitRequested)app.quit()});
 }).catch(err=>{const line=`[${new Date().toISOString()}] startup failed: ${err?.stack||err}\n`;try{require('node:fs').appendFileSync(path.join(app.getPath('userData'),'crash.log'),line)}catch{}console.error(line);app.exit(1);});
}
