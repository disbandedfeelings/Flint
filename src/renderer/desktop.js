'use strict';
(() => {
  const api = window.flint;
  if (!api) return;
  try { localStorage.removeItem('flint.groq.v1'); } catch (_) { }
  const byId = id => document.getElementById(id);
  const html = value => String(value ?? '').replace(/[&<>\"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const call = async fn => {
    try { return await fn(); } catch (error) { toast(error?.message || 'Desktop operation failed'); return null; }
  };
  const money = n => { n = Number(n) || 0; return n > 1024 ** 3 ? (n / 1024 ** 3).toFixed(1) + ' GB' : n > 1024 ** 2 ? (n / 1024 ** 2).toFixed(0) + ' MB' : n > 1024 ? (n / 1024).toFixed(0) + ' KB' : n + ' B'; };
    const readResult = r => {
      try { return JSON.parse(r.output); } catch { return r.output; }
  };
  const systemState = { info: null, processes: [], timer: null, folder: null, journal: null, preview: null, screenshotTimer: null };

      function liveMessages() {
        const m = byId('msgs'); if (!m) return;
        m.innerHTML = S.msgs.map((x, i) => `<div class="m ${x.c}" data-i="${i}">${mi(x)}</div>`).join('');
        const section = byId('v-assistant'); if (section) section.scrollTop = section.scrollHeight;
      }
      async function refreshAssistant() {
        desktopConfig = await api.getConfig(); G.model = desktopConfig.model; G.list = await api.listModels().catch(() => []); mdl();
        const cfg = desktopConfig;S.chats=await api.getChats().catch(()=>[]);S.workflows=await api.getWorkflows().catch(()=>[]);
        if (S.view === 'assistant') liveMessages();
      }
      async function refreshMonitor() {
        const [ir, pr] = await Promise.all([api.getSystemInfo(), api.listProcesses()]);
        const info = readResult(ir); if (!ir?.ok) throw new Error(ir?.output || 'System information unavailable');
        systemState.info = info; systemState.processes = readResult(pr) || [];
        if (S.view === 'monitor') R('monitor');
      }
      const formatBytes = money;
      V.monitor = () => {
        const x = systemState.info; if (!x) return head('System Monitor', 'Live CPU, memory, GPU, storage and network data.', 'Loading') + '<div class="pn">Reading system sensors…</div>';
        const cpu = Number(x.load?.currentLoad) || 0, mem = x.mem || {}, gpu = x.gpu?.controllers || [], disk = x.disk || [], net = x.network || [];
        const cards = [['CPU', cpu.toFixed(1) + '%', x.cpu?.brand || 'Processor'], ['Memory', formatBytes(mem.used) + ' / ' + formatBytes(mem.total), ((mem.used / (mem.total || 1)) * 100).toFixed(1) + '% used'], ['GPU', gpu.length ? gpu.map(g => `${g.model || 'GPU'} ${Number(g.utilizationGpu || 0).toFixed(1)}%`).join('<br>') : 'GPU telemetry unavailable', gpu.map(g => g.model).join(', ') || 'No GPU controller reported'], ['Storage', disk.map(d => `${html(d.mount)} ${formatBytes(d.used)} / ${formatBytes(d.size)}`).join('<br>') || 'Unavailable', 'Disk usage'], ['Network', net.map(n => `${html(n.iface)} ↓ ${formatBytes(n.rx_sec)}/s ↑ ${formatBytes(n.tx_sec)}/s`).join('<br>') || 'No active interface', 'Network throughput']];
        const processes = (systemState.processes || []).slice(0, 60);
        return head('System Monitor', 'Live readings from your PC.', 'Real system data') + `<div class="g3">${cards.map(([n, v, d]) => `<div class="pn"><h3>${n}</h3><div style="font-size:24px;font-weight:300">${v}</div><small>${d}</small></div>`).join('')}</div><div class="pn" style="margin-top:14px"><h3>Running processes · ${processes.length}</h3>${processes.map(p => `<div class="row"><div>${html(p.name)}<small>PID ${p.pid}</small></div><small>${Number(p.cpu || 0).toFixed(1)}% CPU</small><small>${formatBytes(p.memory || 0)}</small><button class="btn" data-a="killpid" data-v="${Number(p.pid)}">Stop</button></div>`).join('')}</div>`;
      };
      V.apps = () => head('Applications', 'Installed Start Menu applications and running state.', 'Live app list') + `<input class="sb" id="q" placeholder="Search applications" value="${html(S.q)}" aria-label="Search applications"><div class="g3" id="ag">${S.apps.filter(a => a.n.toLowerCase().includes(S.q.toLowerCase())).map(a => `<div class="pn ap"><div class="ic">${html(a.n[0])}</div><div><div>${html(a.n)}</div><small><i class="dot" style="background:${a.r ? 'var(--ok)' : 'var(--dim)'};animation:none"></i>${a.r ? 'Running' : 'Not running'}</small></div><button class="btn" data-a="appaction" data-v="${html(a.n)}" data-running="${a.r ? 1 : 0}">${a.r ? 'Close' : 'Open'}</button></div>`).join('')}</div>`;
      V.files = () => { const folder = systemState.folder || desktopConfig.downloads || ''; return head('File Manager', html(folder || 'Your Downloads folder'), 'Real files') + `<div class="fl" style="margin-bottom:14px"><button class="btn" data-a="pickfolder">Choose folder</button><button class="btn p" data-a="previeworg">Organize by type · Preview</button>${systemState.journal ? '<button class="btn" data-a="undorg">Undo organize</button>' : ''}</div>${systemState.preview ? `<div class="pn" style="margin-bottom:14px"><h3>Preview · ${systemState.preview.length} files</h3>${systemState.preview.slice(0, 100).map(f => `<div class="row"><div>${html(f.name)}</div><small>${html(f.category)}</small></div>`).join('')}<button class="btn p" data-a="applyorg">Apply organization</button><button class="btn" data-a="cancelorg">Cancel</button></div>` : ''}<div class="pn">${(S.files || []).map(f => `<div class="row"><span class="ic" style="width:30px;height:30px;font-size:10px">${html((f.name || '').split('.').pop())}</span><div>${html(f.name)}<small>${html(f.type || '')}</small></div><small>${f.size ? formatBytes(f.size) : ''}</small></div>`).join('') || '<small>Choose a folder to view its files.</small>'}</div>` };
      V.history = () => head('Activity History', 'Append-only desktop audit events.', 'Audit log') + `<input class="sb" id="auditq" placeholder="Search activity" aria-label="Search activity"><div class="pn"><div class="tl">${(S.audit || []).map(e => `<div class="e"><div>${html(e.tool)} · ${html(JSON.stringify(e.arguments || {}).slice(0, 300))}</div><small>${html(e.timestamp)} · ${html(JSON.stringify(e.result || {}).slice(0, 400))} · exit ${e.exitCode ?? '—'} · ${e.durationMs || 0}ms</small></div>`).join('') || '<small>No audit records yet.</small>'}</div></div>`;
      V.control = () => head('Computer Control', 'Live screenshot preview and tool execution.', 'Real desktop') + `<div class="two"><div class="pn"><h3>Desktop overview</h3><div class="scr" id="screenshot-preview">Screenshot loading…</div><button class="btn" data-a="refreshscreen">Refresh screenshot</button></div><div class="pn"><h3>Execution panel</h3><ul class="st" id="ex">${(S.ex || []).map(x => `<li class="${x.s === 2 ? 'done' : x.s === 1 ? 'on' : ''}">${html(x.x)}<time>${html(x.ts || '')}</time></li>`).join('')}</ul><button class="btn" data-a="killactive">Stop current run</button></div></div>`;
      V.assistant = () => head('AI Assistant', 'Streaming conversation with Flint.', 'Persistent chats') + `<div class="fl" style="margin-bottom:12px"><button class="btn p" data-a="newchat">New chat</button>${(S.chats||[]).map(c=>`<button class="chip" data-a="setchat" data-v="${html(c.id)}">${html(c.title||'Chat')}</button>`).join('')}</div><div id="msgs" style="max-width:760px">${S.msgs.map((m,i)=>`<div class="m ${m.c}" data-i="${i}">${mi(m)}</div>`).join('')}</div>`;
      V.auto=()=>head('Automation','Saved workflows with scheduling.','Persistent workflows')+`<div class="pn">${(S.workflows||[]).map((w,i)=>`<div class="row"><div>${html(w.name)}<small>${html(w.schedule||'manual')} · ${(w.prompts||[]).length} prompt steps</small></div><button class="btn p" data-a="runworkflow" data-v="${html(w.id)}">Run</button><button class="btn" data-a="edit" data-v="${i}">Edit</button><button class="btn" data-a="deleteworkflow" data-v="${html(w.id)}">Delete</button></div>`).join('')||'<small>No workflows saved.</small>'}</div><div class="pn" style="margin-top:14px"><h3>Workflow editor${S.editWorkflow?' · '+html(S.editWorkflow.name):''}</h3><div class="fl">${(S.wf||[]).map((p,i)=>`<span class="chip">${html(typeof p==='string'?p:p.prompt)}<button data-a="delstep" data-v="${i}">×</button></span>`).join('')}</div><div class="fl" style="margin-top:12px"><input class="sb" id="wfinput" placeholder="Add a prompt/tool step"><button class="btn" data-a="addstep">Add step</button><select class="sb" id="wfschedule"><option value="manual">Manual</option><option value="on-login">On login</option><option value="0 9 *">Daily 09:00</option><option value="0 17 *">Daily 17:00</option></select><button class="btn p" data-a="saveworkflow">Save workflow</button></div></div>`;
      V.settings = () => { const base = groqPanel(); const cfg = desktopConfig || {}; const opts = '<option value="ask-risky"' + (cfg.permissionMode === 'ask-risky' ? ' selected' : '') + '>Ask for risky only (default)</option><option value="ask-every-time"' + (cfg.permissionMode === 'ask-every-time' ? ' selected' : '') + '>Ask every time</option><option value="full-trust"' + (cfg.permissionMode === 'full-trust' ? ' selected' : '') + '>Full trust</option>'; return head('Settings', 'Encrypted credentials and computer-control permissions.', 'Desktop settings') + `<div class="stg">${base}<div class="pn"><h3>Computer control</h3><div class="row"><div>Permission mode<small>Writes outside your workspace, deletes, process stops, installs, and shell commands need approval in risky-only mode.</small></div><select class="sb" id="pmode">${opts}</select></div><div class="row"><div>Full trust<small>Always show a confirmation dialog before enabling.</small></div><span class="chip ${cfg.fullTrust ? 'on' : ''}">${cfg.fullTrust ? 'FULL TRUST ENABLED' : 'Off'}</span></div><div class="row"><div>Start with Windows</div><input type="checkbox" id="autolaunch"${cfg.autoLaunch ? ' checked' : ''}></div></div><div class="pn"><h3>Core</h3><div class="row"><div>Core intensity</div><input type="range" id="gl" min=".4" max="1.5" step=".05" value="${set.gl}"></div>${['rot', 'mo', 'dense'].map(k => { const t = TG.find(x => x[0] === k); return `<div class="row"><div>${t[1]}<small>${t[2]}</small></div><button class="tg ${set[k] ? 'on' : ''}" data-a="tg" data-v="${k}" role="switch" aria-checked="${!!set[k]}"></button></div>` }).join('')}</div></div>` };

      const loadFolder = async p => { systemState.folder = p; S.files = await api.listDir(p || desktopConfig.downloads); R('files') };
      const refreshApps = async () => { const [apps, procs] = await Promise.all([api.listApplications(), api.listProcesses()]); const list = Array.isArray(apps) ? apps : []; const processNames = new Set((readResult(procs) || []).map(p => String(p.name).toLowerCase().replace(/\.exe$/, ''))); S.apps = list.map(a => ({ n: a.name || a.Name || a.AppID, r: processNames.has(String(a.name || a.Name || '').toLowerCase().replace(/\.exe$/, '')) })).filter(a => a.n); if (S.view === 'apps') R('apps') };
      async function refreshActivity(query = '') { S.audit = await api.getAuditLog(query); if (S.view === 'history') R('history') }
      async function refreshScreenshot() { const data = await api.takeScreenshot(); const box = byId('screenshot-preview'); if (box && data) box.innerHTML = `<img alt="Desktop screenshot" src="${html(data)}" style="width:100%;height:100%;object-fit:contain;border-radius:18px">`; }
      function liveToolEvents() {
        api.onAgentEvent(event => {
          let m = S.msgs.find(x => x.runId === event.runId); if (!m && event.runId) m = S.msgs[S.msgs.length - 1]; if (!m || m.c !== 'k') return; m.runId = event.runId;
          if (event.type === 'text') { m.stream = true; m.t = (m.t || '') + (event.text || ''); drawM(m) }
          else if (event.type === 'step') { m.th = false; m.steps = m.steps || []; const last = m.steps[m.steps.length - 1]; if (event.result && last) last.x += ' · ' + String(event.result).slice(0, 350); else m.steps.push({ x: event.text || event.tool || 'Working', s: 1 }); drawM(m); if (S.view === 'control') { S.ex = m.steps; R('control') } }
          else if (event.type === 'approval') { m.conf = true; m.approvalId = event.runId; m.steps = m.steps || []; m.steps.push({ x: event.text || 'Approval required', s: 1 }); drawM(m); const approve = confirm((event.text || 'Approve this operation?') + '\n\nOK = Approve   Cancel = Reject'); api.approve(event.runId, approve) }
          else if (event.type === 'error') { m.th = false; m.t = event.text || 'Request failed'; drawM(m); S.busy = 0; setS('idle') }
          else if (event.type === 'done') { m.th = false; m.t = m.t || event.text || 'Completed.'; m.conf = false; drawM(m); S.busy = 0; setS('completed'); if(S.currentChat)void api.saveChatMessage(S.currentChat,'assistant',m.t); refreshActivity(); }
        });
      }
      document.addEventListener('click', event => {
        const button = event.target.closest('[data-a]'); if (!button) return; const action = button.dataset.a;
        if (['gsv', 'gtest', 'gdel', 'stop', 'appaction', 'pickfolder', 'previeworg', 'applyorg', 'undorg', 'cancelorg', 'refreshscreen', 'killactive', 'killpid', 'org', 'open', 'sim', 'auto', 'wf', 'edit', 'newchat', 'saveworkflow', 'deleteworkflow', 'runworkflow', 'addstep', 'delstep', 'setchat'].includes(action)) {
          event.preventDefault(); event.stopImmediatePropagation();
          void call(async () => {
            if (action === 'gsv') { const key = byId('gk')?.value?.trim(); if (!key) throw Error('Paste your Groq API key first'); await api.setApiKey(key); gstat('Encrypted key saved. Loading models…', 'ok'); G.list = await api.listModels(); gstat('Connected. ' + G.list.length + ' models available.', 'ok'); mdl(); R('settings'); }
            if (action === 'gtest') { gstat('Loading models…', ''); G.list = await api.listModels(); gstat('Connected. ' + G.list.length + ' models available.', 'ok'); if (S.view === 'settings') R('settings') }
            if (action === 'gdel') { await api.removeApiKey(); gstat('Key removed', ''); toast('Secure key removed'); }
            if(action==='newchat'){const id='chat-'+crypto.randomUUID();S.currentChat=id;S.msgs=[];void api.getChats().then(chats=>{S.chats=chats});go('assistant')}
            if(action==='setchat'){const chat=S.chats.find(c=>c.id===button.dataset.v);if(chat){S.currentChat=chat.id;S.msgs=chat.messages.map(x=>({c:x.role==='user'?'u':'k',t:x.content}));go('assistant')}}
            if(action==='saveworkflow'){const name=prompt('Workflow name',S.editWorkflow?.name||'New workflow');if(!name)return;const prompts=(S.wf||[]).map(x=>typeof x==='string'?x:x.prompt).filter(Boolean);const id=await api.saveWorkflow({id:S.editWorkflow?.id,name,prompts,schedule:byId('wfschedule')?.value||'manual',enabled:true});S.workflows=await api.getWorkflows();S.editWorkflow=S.workflows.find(w=>w.id===id);R('auto')}
            if(action==='deleteworkflow'){await api.deleteWorkflow(button.dataset.v);S.workflows=await api.getWorkflows();R('auto')}
            if(action==='runworkflow'){await api.runWorkflow(button.dataset.v);toast('Workflow started')}
            if(action==='addstep'){const input=byId('wfinput'),v=input?.value.trim();if(v){S.wf=[...(S.wf||[]),v];R('auto')}}
            if(action==='delstep'){S.wf.splice(Number(button.dataset.v),1);R('auto')}
            if (action === 'stop' || action === 'killactive') { await api.stopRun(); S.busy = 0; setS('idle'); toast('Stopped. Child processes terminated.') }
            if (action === 'appaction') { const name = button.dataset.v, running = button.dataset.running === '1'; await api.launchApp(name, running ? 'close' : 'open'); await refreshApps() }
            if (action === 'pickfolder') { const picked = await api.pickFolder(); if (picked) await loadFolder(picked) }
            if (action === 'previeworg') { const root = systemState.folder || desktopConfig.downloads; if (!root) throw Error('Select a folder first'); systemState.preview = await api.organizePreview(root); R('files') }
            if (action === 'applyorg') { systemState.journal = await api.organizeApply(systemState.folder || desktopConfig.downloads); systemState.preview = null; await loadFolder(systemState.folder || desktopConfig.downloads) }
            if (action === 'undorg') { if (!systemState.journal) throw Error('Nothing to undo'); await api.undoOrganization(systemState.journal); systemState.journal = null; await loadFolder(systemState.folder || desktopConfig.downloads) }
            if (action === 'cancelorg') { systemState.preview = null; R('files') }
            if (action === 'refreshscreen') { await refreshScreenshot() }
            if (action === 'killpid') { await api.killProcess(Number(button.dataset.v)); await refreshMonitor() }
            if (action === 'org') { if (S.org) { await api.undoOrganization(systemState.journal); S.org = 0; systemState.journal = null } else { systemState.preview = await api.organizePreview(systemState.folder || desktopConfig.downloads); S.org = 1; R('files'); return } await loadFolder(systemState.folder || desktopConfig.downloads) }
            if (action === 'open') { await api.launchApp(button.dataset.v, 'open'); await refreshApps() }
            if (action === 'sim') { await refreshScreenshot() }
            if(action==='auto'){const wf=S.workflows?.[Number(button.dataset.v)];if(wf)await api.runWorkflow(wf.id)}
            if(action==='wf')toast('Save this workflow before running it');
            if(action==='edit'){S.editWorkflow=S.workflows?.[Number(button.dataset.v)];S.wf=S.editWorkflow?.prompts||[];R('auto')}
          });
        }
      }, true);
      document.addEventListener('submit', event => { if (event.target.id !== 'cb') return; event.preventDefault(); event.stopImmediatePropagation(); ask(byId('in').value) }, true);
      document.addEventListener('change', event => { const el = event.target; if (el.id === 'gm') { G.model = el.value; gStore(); mdl(); void api.setModel(G.model).catch(e => toast(e.message)) } if (el.id === 'pmode') { const mode = el.value; void call(async () => { if (mode === 'full-trust' && !await api.confirmFullTrust()) { desktopConfig = await api.getConfig(); R('settings'); return } desktopConfig = await api.setPermissionMode(mode); R('settings') }) } if (el.id === 'autolaunch') void api.setAutoLaunch(el.checked).catch(e => toast(e.message)); }, true);
      document.addEventListener('input', event => { if (event.target.id === 'q') { S.q = event.target.value; void refreshApps() } if (event.target.id === 'auditq') void refreshActivity(event.target.value) }, true);
      const oldGo = go; go = function (id) { oldGo(id); if(id==='settings'){void api.getConfig().then(c=>{desktopConfig=c;R('settings')});void api.listModels().then(m=>{G.list=m;R('settings')}).catch(()=>{})}if(id==='assistant'){void api.getChats().then(chats=>{S.chats=chats;R('assistant')}).catch(()=>{})}if(id==='auto'){void api.getWorkflows().then(w=>{S.workflows=w;R('auto')}).catch(()=>{})} if (id === 'monitor') void refreshMonitor().catch(e => toast(e.message)); if (id === 'apps') void refreshApps().catch(e => toast(e.message)); if (id === 'files') void loadFolder(systemState.folder || desktopConfig.downloads).catch(e => toast(e.message)); if (id === 'history') void refreshActivity(); if (id === 'control') void refreshScreenshot().catch(e => { const b = byId('screenshot-preview'); if (b) b.textContent = e.message }) };
      api.getConfig().then(c => { desktopConfig = c; G.model = c.model; mdl(); if (S.view === 'settings') R('settings'); }).catch(e => toast(e.message));
      liveToolEvents();
      api.onKillHotkey(() => { S.busy = 0; setS('idle'); toast('Stopped. Child process trees terminated.') });
      setInterval(() => { if (S.view === 'monitor') void refreshMonitor().catch(() => { }); if (S.view === 'apps') void refreshApps().catch(() => { }) }, 4000);
      const listen = byId('mic'); if (listen) listen.title = 'Push to talk · Groq Whisper';
      A.mic = async () => { if(S.mic){if(listen.onclick)listen.onclick();return} if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { toast('Microphone recording is not supported on this system'); return } if (S.mic) { S.mic = 0; return } try { const stream = await navigator.mediaDevices.getUserMedia({ audio: true }); const recorder = new MediaRecorder(stream); const chunks = []; recorder.ondataavailable = e => e.data.size && chunks.push(e.data); recorder.onstop = async () => { stream.getTracks().forEach(t => t.stop()); try { const audio=new Uint8Array(await new Blob(chunks,{type:recorder.mimeType||'audio/webm'}).arrayBuffer());const text=await api.recordAndTranscribe(audio);S.mic=0;setS('idle');listen.classList.remove('on');listen.title='Push to talk · Groq Whisper';byId('in').value = text; if (text) await ask(text) } catch (e) { toast(e.message || 'Transcription failed') } }; S.mic = 1; setS('listening'); recorder.start(); listen.classList.add('on'); listen.title = 'Stop recording'; listen.onclick = () => { if (recorder.state !== 'inactive') recorder.stop(); listen.classList.remove('on'); listen.title = 'Push to talk · Groq Whisper' }; } catch (e) { toast(e.message || 'Microphone permission was denied') } };
      A.killpid = pid => void call(async () => { await api.killProcess(Number(pid)); await refreshMonitor() });
      A.pickfolder = () => void call(async () => { const p = await api.pickFolder(); if (p) await loadFolder(p) });
      A.previeworg = () => void call(async () => { systemState.preview = await api.organizePreview(systemState.folder || desktopConfig.downloads); R('files') });
      A.applyorg = () => void call(async () => { systemState.journal = await api.organizeApply(systemState.folder || desktopConfig.downloads); systemState.preview = null; await loadFolder(systemState.folder || desktopConfig.downloads) });
      A.undorg = () => void call(async () => { await api.undoOrganization(systemState.journal); systemState.journal = null; await loadFolder(systemState.folder || desktopConfig.downloads) });
      if (S.view === 'overview') setTimeout(() => { if (S.view === 'monitor') refreshMonitor(); }, 0);
    })();
