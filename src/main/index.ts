import { app, BrowserWindow, globalShortcut, Menu, nativeImage, Tray, session } from 'electron';
import path from 'node:path';
import { SecurityRuntime, registerIpc, primeHardwareCache } from './security';
import { Agent } from './agent';
import { LocalData } from './data';
import { Scheduler } from './scheduler';
import { ChannelRegistry } from './ipc-registry';
import { registerAppIpc } from './app-ipc';
import { createMainWindow } from './window';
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
  win=await createMainWindow(icon);
  win.on('close',e=>{if(!quitRequested){e.preventDefault();win?.hide()}});
  win.on('closed',()=>{win=null});
  tray=new Tray(icon);tray.setToolTip('Flint');tray.setContextMenu(Menu.buildFromTemplate([{label:'Show Flint',click:show},{label:'Stop current run',click:()=>{void agent?.stop()}},{type:'separator'},{label:'Quit Flint',click:()=>{quitRequested=true;scheduler?.stop();void agent?.stop().finally(()=>app.quit())}}]));tray.on('click',toggle);globalShortcut.register('Control+Alt+Space',toggle);globalShortcut.register('Control+Alt+K',()=>{void agent?.stop();win?.webContents.send('kill-hotkey')});
  app.on('before-quit',event=>{if(!quitRequested){event.preventDefault();quitRequested=true;scheduler?.stop();globalShortcut.unregisterAll();tray?.destroy();void agent?.stop().finally(()=>app.quit())}});
  app.on('window-all-closed',()=>{if(process.platform!=='darwin'&&quitRequested)app.quit()});
 }).catch(err=>{const line=`[${new Date().toISOString()}] startup failed: ${err?.stack||err}\n`;try{require('node:fs').appendFileSync(path.join(app.getPath('userData'),'crash.log'),line)}catch{}console.error(line);app.exit(1);});
}
