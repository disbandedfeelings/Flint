'use strict';
(() => {
  const api = window.flint; if (!api) return;
  const q = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const state = { folder: null, journal: null, preview: null, chats: [], workflows: [], info: null, processes: [], audit: [], undo: null, af: '' };
  let cfg = { model: 'llama-3.3-70b-versatile', permissionMode: 'ask-risky', fullTrust: false, autoLaunch: false };
  const notify = e => toast(cleanIpcError(e), 'bad');

  function cleanIpcError(e) {
    let m = e && (e.message || e.reason) ? String(e.message || e.reason) : String(e || 'Request failed');
    m = m.replace(/^Error invoking remote method '[^']*':\s*/i, '');
    m = m.replace(/^(?:Error:\s*)+/i, '');
    m = m.replace(/\s*at\s+(?:Object\.)?<anonymous>[\s\S]*$/i, '');
    return m.trim() || 'Request failed';
  }
  const parse = r => { try { return JSON.parse(r.output) } catch { return r?.output } };
  const bytes = n => { n = Number(n) || 0; return n > 1073741824 ? (n / 1073741824).toFixed(1) + ' GB' : n > 1048576 ? (n / 1048576).toFixed(0) + ' MB' : n > 1024 ? (n / 1024).toFixed(0) + ' KB' : n + ' B' };
  const stamp = () => new Date().toLocaleTimeString();
  const cap = (s, n = 65536) => { s = String(s || ''); return s.length > n ? s.slice(0, n) + '\n[output truncated]' : s };

  function syncTrust() {
    const badge = q('#ftb');
    const on = !!(desktopConfig.fullTrust && desktopConfig.permissionMode === 'full-trust');
    if (badge) badge.hidden = !on;
    document.body.classList.toggle('fulltrust', on);
  }
  window.__flintSyncTrust = syncTrust;

  function setKeyStatus(text, kind = '', at = '') {
    gst = { t: String(text || ''), k: kind || '', at: at || stamp() };
    const el = q('#gs');
    if (el) { el.textContent = gst.t + (gst.at ? ' · ' + gst.at : ''); el.className = 'gs ' + gst.k; }
  }
  function setKeyInfo(s) {
    Object.assign(keyInfo, {
      hasKey: !!s?.hasKey,
      hint: '',
      encryption: !!s?.encryptionAvailable,
      backend: s?.backend || 'Windows DPAPI (safeStorage)',
      error: '',
      storePath: s?.storePath || ''
    });
  }
  function statusFromMain(s) {
    if (!s) return;
    if (s.hasKey) {
      if (s.lastError) setKeyStatus(s.lastError, 'bad', s.lastErrorAt || '');
      else if (s.modelCount) setKeyStatus(s.message || ('Key saved · ' + s.modelCount + ' models available'), 'ok', s.lastTestAt || '');
      else setKeyStatus(s.message || 'Key saved. Press Test key to check it with Groq.', 'ok', s.lastTestAt || '');
    } else setKeyStatus('Not connected. No Groq API key is stored.', '');
  }
  async function persistModelChoice() {
    if (!G.list.length) return;
    const preferred = G.list.includes(G.model) ? G.model : (G.list.includes('llama-3.3-70b-versatile') ? 'llama-3.3-70b-versatile' : G.list[0]);
    if (preferred !== G.model) { G.model = preferred; await api.setModel(preferred).catch(() => { }); }
    gStore(); mdl();
  }

  const openChat = chat => { S.currentChat = chat.id; S.msgs = chat.messages.map(x => ({ c: x.role === 'user' ? 'u' : 'k', t: x.content })); go('assistant') };
  const submitChat = async text => {
    text = String(text || '').trim(); if (!text || S.busy) return;
    if (S.att) { text += ' (attached filename: ' + S.att + '; inspect it only with file tools if appropriate)'; S.att = 0; drawAtt(); }
    q('#in').value = '';
    add({ c: 'u', t: text });
    S.busy = 1;
    const m = add({ c: 'k', t: '', th: 1, stream: true, steps: [] });
    setS('thinking');
    S.currentChat = S.currentChat || 'chat-' + crypto.randomUUID();
    try { await api.runAgent(text, S.currentChat); }
    catch (e) { m.th = 0; m.t = cleanIpcError(e); drawM(m); S.busy = 0; setS('idle'); }
  };

  async function apps() {
    const [appsResult, processResult] = await Promise.all([api.listApplications(), api.listProcesses()]);
    const running = new Set((parse(processResult) || []).map(x => String(x.name).toLowerCase().replace(/\.exe$/, '')));
    S.apps = (Array.isArray(appsResult) ? appsResult : []).map(x => ({ n: x.name || x.Name || x.AppID, running: running.has(String(x.name || x.Name || '').toLowerCase().replace(/\.exe$/, '')) })).filter(x => x.n);
    if (S.view === 'apps') R('apps');
  }
  async function monitor() {
    const [a, b] = await Promise.all([api.getSystemInfo(), api.listProcesses()]);
    if (!a.ok) throw Error(a.output);
    S.info = parse(a); S.processes = parse(b) || [];
    if (S.view === 'monitor') R('monitor');
  }
  async function folder(p) {
    state.folder = p || state.folder || null;
    S.files = await api.listDir(state.folder || undefined);
    state.undo = await api.getLatestUndo().catch(() => null);
    if (!state.journal && state.undo) state.journal = state.undo.id;
    if (S.view === 'files') R('files');
  }
  async function activity(query = '') { state.audit = await api.getAuditLog(query); if (S.view === 'history') R('history'); }
  async function screenshot() {
    const data = await api.takeScreenshot();
    const box = q('#screenshot-preview');
    if (box) box.innerHTML = `<img src="${esc(data)}" alt="Desktop screenshot" style="width:100%;height:100%;object-fit:contain;border-radius:18px">`;
  }

  function drawApps() {
    return head('Applications', 'Installed applications and current running state.', 'Start Menu apps') + `<input class="sb" id="q" value="${esc(S.q)}" placeholder="Search applications"><div class="g3">${(S.apps || []).filter(a => a.n.toLowerCase().includes((S.q || '').toLowerCase())).map(a => `<div class="pn ap"><div class="ic">${esc(a.n[0])}</div><div>${esc(a.n)}<small>${a.running ? 'Running' : 'Not running'}</small></div><button class="btn" data-action="app" data-name="${esc(a.n)}" data-running="${a.running}">${a.running ? 'Close' : 'Open'}</button></div>`).join('') || `<div class="empty">${eic('M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z')}<b>No apps found</b><small>Try a different search, or check that the app is installed.</small></div>`}</div>`;
  }
  function drawMonitor() {
    const x = S.info;
    if (!x) return head('System Monitor', 'Live hardware readings.', 'Loading') + '<div class="pn">Reading sensor data…</div>';
    const mem = x.mem || {}, gpus = x.gpu?.controllers || [];
    const gpuText = gpus.map(g => {
      const util = g.utilizationGpu == null ? 'utilization n/a' : `${Number(g.utilizationGpu).toFixed(0)}%`;
      const vram = g.memoryTotal ? ` · ${bytes((g.memoryUsed || 0) * 1048576)} / ${bytes(g.memoryTotal * 1048576)}` : '';
      return `${esc(g.model || g.vendor || 'GPU')} ${util}${vram}`;
    }).join('<br>') || 'No GPU reported by the OS';
    const cpuPct = Number(x.load?.currentLoad) || 0;
    const memPct = mem.total ? (mem.used / mem.total) * 100 : 0;
    const gpuPct = gpus.length ? gpus.reduce((a, g) => a + (Number(g.utilizationGpu) || 0), 0) / gpus.length : null;
    const diskPct = (x.disk || []).reduce((a, d) => Math.max(a, d.size ? (d.used / d.size) * 100 : 0), 0);
    const cards = [
      ['CPU', cpuPct.toFixed(1) + '%', esc(x.cpu?.brand || x.cpu?.manufacturer || 'CPU') + (x.temp?.main > 0 ? ` · ${Number(x.temp.main).toFixed(0)}°C` : ''), cpuPct],
      ['Memory', bytes(mem.used) + ' / ' + bytes(mem.total), ((mem.used / (mem.total || 1)) * 100).toFixed(1) + '% used', memPct],
      ['GPU', gpuText, 'Graphics hardware', gpuPct],
      ['Disk', (x.disk || []).slice(0, 4).map(d => `${esc(d.mount)} ${bytes(d.used)} / ${bytes(d.size)}`).join('<br>'), 'Storage', diskPct],
      ['Network', (x.network || []).slice(0, 4).map(n => `${esc(n.iface)} ↓ ${bytes(n.rx_sec)}/s ↑ ${bytes(n.tx_sec)}/s`).join('<br>'), 'Live interfaces', null]
    ];
    return head('System Monitor', 'Live CPU, memory, GPU, disk and network.', 'Real data') + `<div class="g3">${cards.map(c => `<div class="pn"><h3>${c[0]}</h3><div style="font-size:21px">${c[1]}</div>${c[3] != null ? `<div class="bar"><i style="width:${Math.max(0, Math.min(100, c[3]))}%"></i></div>` : ''}<small>${c[2]}</small></div>`).join('')}</div><div class="fl" style="margin:var(--s4) 0 var(--s2)"><small>Live · updated ${new Date().toLocaleTimeString()}</small></div><div class="pn"><h3>Processes · ${(S.processes || []).length}</h3><div class="prochead"><span style="flex:1">Name</span><span style="min-width:56px;text-align:right">CPU</span><span style="min-width:70px;text-align:right">Memory</span><span style="min-width:56px"></span></div>${(S.processes || []).slice(0, 50).map(p => `<div class="row"><div>${esc(p.name)}<small>PID ${p.pid}</small></div><small>${Number(p.cpu || 0).toFixed(1)}% CPU</small><small>${bytes(p.memory)}</small><button class="btn" data-action="kill" data-pid="${p.pid}">Stop</button></div>`).join('')}</div>`;
  }
  const extColor = n => {
    const e = (String(n || '').split('.').pop() || '').toLowerCase();
    return ({ md: '#8ab4ff', txt: '#a8d98f', png: '#ffb85c', jpg: '#ffb85c', jpeg: '#ffb85c', gif: '#ffb85c', webp: '#ffb85c', pdf: '#ff9b85', zip: '#c9a2ff', rar: '#c9a2ff', '7z': '#c9a2ff', exe: '#ff9b85', msi: '#ff9b85', mp3: '#8ab4ff', mp4: '#8ab4ff', mov: '#8ab4ff', doc: '#8ab4ff', docx: '#8ab4ff', xls: '#a8d98f', xlsx: '#a8d98f' })[e] || 'var(--am)';
  };
  function drawFiles() {
    const root = state.folder || '';
    const parent = state.folder ? state.folder.replace(/[\\/][^\\/]+$/, '') : '';
    return head('File Manager', esc(root || 'Downloads'), 'Real files') + (root ? `<div class="pn" style="margin-bottom:14px;padding:var(--s3) var(--s4);display:flex;align-items:center;gap:var(--s2)"><svg viewBox="0 0 24 24" style="width:15px;height:15px;color:var(--am)"><path d="M3 6h7l2 2h9v11H3z"/></svg><code style="font-size:var(--fs-sm);color:var(--dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(root)}</code><span class="sp"></span><button class="btn" data-action="up">Up</button></div>` : '') + `<div class="fl" style="margin-bottom:14px"><button class="btn" data-action="pick">Choose folder</button><button class="btn p" data-action="preview">Organize by type · Preview</button>${state.journal ? '<button class="btn" data-action="undo">Undo last organize</button>' : ''}</div>${state.preview ? `<div class="pn"><h3>Preview · ${state.preview.length} files</h3>${state.preview.slice(0, 150).map(x => `<div class="row"><div>${esc(x.name)}</div><small>${esc(x.category)}</small></div>`).join('')}<div class="fl" style="margin-top:14px"><button class="btn p" data-action="apply">Apply moves</button><button class="btn" data-action="cancel">Cancel</button></div></div>` : ''}<div class="pn">${(S.files || []).map(x => `<div class="row"><span class="ic" style="color:${extColor(x.name)};border-color:${extColor(x.name)}55">${esc((x.name || '').split('.').pop().slice(0,4).toUpperCase())}</span><div>${esc(x.name)}<small>${esc(x.type)}</small></div><small>${bytes(x.size)}</small></div>`).join('') || `<div class="empty">${eic('M7 3h7l4 4v14H7zM14 3v4h4')}<b>Folder is empty</b><small>No files in this folder, or pick a different one.</small></div>`}</div>`;
  }
  function drawActivity() {
    const tools = [...new Set(state.audit.map(x => x.tool).filter(Boolean))].slice(0, 8);
    const rows = state.audit.filter(x => !state.af || x.tool === state.af);
    return head('Activity History', 'Append-only tool audit log.', 'Audit log')
      + `<input class="sb" id="auditq" placeholder="Search activity">`
      + (tools.length ? `<div class="fl" style="margin-bottom:14px">${[['', 'All'], ...tools.map(t => [t, t])].map(([v, l]) => `<button class="chip ${state.af === v ? 'on' : ''}" data-action="afilter" data-v="${esc(v)}">${esc(l)}</button>`).join('')}</div>` : '')
      + `<div class="pn">${rows.map(x => `<div class="e"><div>${esc(x.tool)} · ${esc(JSON.stringify(x.arguments || {}).slice(0, 240))}</div><small>${esc(x.timestamp)} · exit ${x.exitCode ?? '—'} · ${x.durationMs || 0} ms · ${esc(String(x.result?.output || '').slice(0, 160))}</small></div>`).join('') || '<small>No activity yet.</small>'}</div>`;
  }
  function drawControl() {
    return head('Computer Control', 'Live desktop screenshot and execution events.', 'Real desktop') + `<div class="two"><div class="pn"><h3>Desktop screenshot</h3><div class="scr" id="screenshot-preview" style="display:block"><div class="skel" style="width:72%;height:56%;margin:0 auto var(--s3)"></div><div class="skel" style="width:44%;height:14%;margin:0 auto"></div></div><button class="btn" data-action="screenshot">Refresh</button></div><div class="pn"><h3>Execution panel</h3><ul class="st">${(S.ex || []).map(x => `<li class="${x.s === 2 ? 'done' : 'on'}">${esc(type(x) === 'string' ? x : (x.text || x.x || 'Working'))}</li>`).join('') || '<li>Idle. Send a command to see real execution steps.</li>'}</ul><button class="btn" data-action="stop">Stop current run</button></div></div>`;
  }
  function drawAssistant() {
    return head('AI Assistant', 'Persistent conversations with Flint.', 'Chats') + `<div class="fl" style="margin-bottom:12px"><button class="btn p" data-action="newchat">New chat</button>${state.chats.map(c => `<button class="chip" data-action="chat" data-id="${esc(c.id)}">${esc(c.title || 'Chat')}</button><button class="btn" data-action="deletechat" data-id="${esc(c.id)}" aria-label="Delete chat">×</button>`).join('')}</div><div id="msgs" style="max-width:760px">${S.msgs.length ? S.msgs.map((m, i) => `<div class="m ${m.c}" data-i="${i}">${mi(m)}</div>`).join('') : `<div class="empty" style="padding:var(--s10) var(--s6)">${eic('M4 5h16v11H10l-5 4v-4H4z')}<b>Start a conversation</b><small>Ask Flint to run commands, manage files, take notes or control your PC. Try a suggestion below the input.</small></div>`}</div>`;
  }
  function drawAuto() {
    return head('Automation', 'Saved prompts with schedules.', 'Persistent workflows') + `<div class="pn">${state.workflows.map((w, i) => `<div class="row"><div>${esc(w.name)}<small><span class="chip ${w.schedule && w.schedule !== 'manual' ? 'on' : ''}" style="padding:0 var(--s2);font-size:var(--fs-xs)">${esc(w.schedule || 'manual')}</span> · ${w.prompts.length} prompts</small></div><button class="btn p" data-action="runwf" data-id="${esc(w.id)}">Run</button><button class="btn" data-action="editwf" data-index="${i}">Edit</button><button class="btn" data-action="delwf" data-id="${esc(w.id)}">Delete</button></div>`).join('') || '<small>No saved workflows. Add steps below and press Save.</small>'}</div><div class="pn autoedit" style="margin-top:14px"><h3>Workflow editor${S.editWorkflow ? ' · ' + esc(S.editWorkflow.name) : ''}</h3><div class="fl">${(S.wf || []).map((p, i) => `<span class="chip wfstep"><b>${i + 1}</b>${esc(typeof p === 'string' ? p : p.prompt)}<button data-action="stepdel" data-index="${i}">×</button></span>`).join('')}</div><div class="fl" style="margin-top:12px"><input class="sb" id="wfinput" placeholder="Prompt step"><button class="btn" data-action="stepadd">Add step</button><select class="sb" id="wfschedule"><option value="manual">Manual</option><option value="on-login">On login</option><option value="0 9 *">Daily 09:00 UTC</option></select><button class="btn p" data-action="savewf">Save</button></div></div>`;
  }

  const originalR = R;
  R = id => {
    if (id === 'apps') $('#v-apps').innerHTML = drawApps();
    else if (id === 'monitor') $('#v-monitor').innerHTML = drawMonitor();
    else if (id === 'files') $('#v-files').innerHTML = drawFiles();
    else if (id === 'history') $('#v-history').innerHTML = drawActivity();
    else if (id === 'control') $('#v-control').innerHTML = drawControl();
    else if (id === 'assistant') $('#v-assistant').innerHTML = drawAssistant();
    else if (id === 'auto') $('#v-auto').innerHTML = drawAuto();
    else if (id === 'notes') $('#v-notes').innerHTML = drawNotes();
    else originalR(id);
    if (id === 'control' && S.view === 'control') setTimeout(() => screenshot().catch(() => { }), 100);
  };

  const originalGo = go;
  go = id => {
    originalGo(id);
    if (id === 'apps') apps().catch(notify);
    if (id === 'monitor') monitor().catch(notify);
    if (id === 'files') folder(state.folder).catch(notify);
    if (id === 'history') activity().catch(notify);
    if (id === 'control') screenshot().catch(e => { if (q('#screenshot-preview')) q('#screenshot-preview').textContent = cleanIpcError(e) });
    if (id === 'assistant') {
      api.getChats().then(x => { state.chats = x || []; R('assistant'); }).catch(notify);
      if (!S.currentChat) S.currentChat = 'chat-' + crypto.randomUUID();
    }
    if (id === 'auto') api.getWorkflows().then(x => { state.workflows = x || []; R('auto'); }).catch(notify);
    if (id === 'notes') loadNotes().catch(notify);
    if (id === 'settings') {
      Promise.all([api.getConfig().catch(() => null), api.getKeyStatus().catch(e => ({ error: cleanIpcError(e) }))]).then(([c, s]) => {
        if (c) { cfg = c; desktopConfig = c; G.model = c.model || G.model; mdl(); }
        if (s) { setKeyInfo(s); statusFromMain(s); }
        syncTrust();
        R('settings');
        if (s?.hasKey && !G.list.length) desktopTestKey().catch(() => { });
      });
    }
  };
  A.go = go;

  document.addEventListener('keydown', e => {
    if (e.target && e.target.id === 'notebody' && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault(); e.stopImmediatePropagation();
      const b = document.querySelector('[data-action="savenote"]'); if (b) b.click();
    }
  }, true);
  document.addEventListener('submit', e => { if (e.target?.id === 'cb') { e.preventDefault(); e.stopImmediatePropagation(); submitChat(q('#in').value); } }, true);
  document.addEventListener('input', e => { if (e.target.id === 'q') { S.q = e.target.value; void apps(); } if (e.target.id === 'auditq') void activity(e.target.value); if (e.target.id === 'notebody') { notesState.draft = e.target.value; notesState.dirty = true; const nd = q('#ndirty'); if (nd) nd.textContent = ' · unsaved'; } }, true);
  document.addEventListener('change', e => {
    const t = e.target;
    (async () => {
      if (t.id === 'gm') {
        G.model = t.value;
        await api.setModel(t.value);
        cfg.model = t.value; desktopConfig.model = t.value;
        toast('Model saved');
      } else if (t.id === 'pmode') {
        if (t.value === 'full-trust') {
          const enabled = await api.confirmFullTrust();
          if (!enabled) { t.value = desktopConfig.permissionMode; toast('Full trust was not enabled'); return; }
          desktopConfig.fullTrust = true; desktopConfig.permissionMode = 'full-trust';
          toast('Full trust enabled. Risky actions will run without asking.');
        } else {
          const p = await api.setPermissionMode(t.value);
          desktopConfig.permissionMode = p.mode; desktopConfig.fullTrust = p.fullTrust;
          toast('Permission mode saved');
        }
        syncTrust();
      } else if (t.id === 'notesq') { notesState.query = t.value; R('notes'); }
      else if (t.id === 'autolaunch') {
        await api.setAutoLaunch(t.checked);
        desktopConfig.autoLaunch = t.checked;
        toast(t.checked ? 'Flint will start with Windows' : 'Start with Windows disabled');
      }
    })().catch(err => { notify(err); if (t.id === 'pmode') t.value = desktopConfig.permissionMode; });
  }, true);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-action]'); if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation();
    (async () => {
      switch (b.dataset.action) {
        case 'stop': case 'killactive': await api.stopRun(); S.busy = 0; setS('idle'); break;
        case 'newchat': S.currentChat = 'chat-' + crypto.randomUUID(); S.msgs = []; S.editWorkflow = null; S.wf = []; go('assistant'); break;
        case 'chat': openChat(state.chats.find(x => x.id === b.dataset.id)); break;
        case 'deletechat': await api.deleteChat(b.dataset.id); state.chats = await api.getChats(); R('assistant'); break;
        case 'app': await api.launchApp(b.dataset.name, b.dataset.running === 'true' ? 'close' : 'open'); await apps(); break;
        case 'pick': state.folder = await api.pickFolder(); if (state.folder) await folder(state.folder); break;
        case 'up': { if (state.folder) { const parent = state.folder.replace(/[\\/][^\\/]+$/, ''); if (parent && parent !== state.folder) { await folder(parent); break; } } break; }
        case 'preview': { const preview = await api.organizePreview(state.folder || undefined); state.preview = Array.isArray(preview) ? preview : []; R('files'); break; }
        case 'apply': { if (!confirm('Apply these file moves? They can be undone.')) break; state.journal = await api.organizeApply(state.folder || undefined); state.preview = null; await folder(state.folder); break; }
        case 'undo': { if (!confirm('Undo the last organize operation?')) break; await api.undoOrganization(state.journal || state.undo?.id); state.journal = null; state.undo = null; await folder(state.folder); break; }
        case 'cancel': state.preview = null; R('files'); break;
        case 'screenshot': await screenshot(); break;
        case 'kill': if (!confirm('Stop this process tree?')) break; await api.killProcess(Number(b.dataset.pid)); await monitor(); break;
        case 'runwf': await api.runWorkflow(b.dataset.id); break;
        case 'delwf': if (!confirm('Delete this workflow?')) break; await api.deleteWorkflow(b.dataset.id); state.workflows = await api.getWorkflows(); R('auto'); break;
        case 'editwf': S.editWorkflow = state.workflows[Number(b.dataset.index)]; S.wf = [...S.editWorkflow.prompts]; R('auto'); break;
        case 'stepadd': { const t = q('#wfinput').value.trim(); if (t) { S.wf = [...(S.wf || []), t]; R('auto'); } break; }
        case 'stepdel': S.wf.splice(Number(b.dataset.index), 1); R('auto'); break;
        case 'savewf': { const name = prompt('Workflow name', S.editWorkflow?.name || 'New workflow'); if (!name) return; const id = await api.saveWorkflow({ id: S.editWorkflow?.id, name, prompts: S.wf || [], schedule: q('#wfschedule').value, enabled: true }); state.workflows = await api.getWorkflows(); S.editWorkflow = state.workflows.find(x => x.id === id); R('auto'); break; }
        case 'note': if (notesState.dirty && notesState.current && !confirm('Discard unsaved changes to "' + notesState.current + '"?')) return; notesState.dirty = false; await openNote(b.dataset.name); break;
        case 'tagfilter': { notesState.query = b.dataset.value; R('notes'); break; }
        case 'openvault': { await api.revealNotesVault(); break; }
        case 'todaynote': { const n = await api.openTodayNote(); await loadNotes(); await openNote(n.name); toast('Daily note ready'); break; }
        case 'newnote': { let name = prompt('Note name (must end in .md)', 'Untitled.md'); if (!name) return; if (!/\.md$/i.test(name)) name += '.md'; await api.writeNote(name, '# ' + name.replace(/\.md$/i, '') + '\n\n'); await loadNotes(); await openNote(name); toast('Note created','ok'); break; }
        case 'notepreview': notesState.preview = !notesState.preview; R('notes'); break;
        case 'savenote': if (!notesState.current) break; await api.writeNote(notesState.current, notesState.draft); notesState.preview = false; notesState.dirty = false; await loadNotes(); await openNote(notesState.current).catch(() => { }); toast('Note saved','ok'); break;
        case 'renamenote': { if (!notesState.current) break; const name = prompt('Rename note to', notesState.current); if (!name || name === notesState.current) return; if (!/\.md$/i.test(name)) name += '.md'; await api.renameNote(notesState.current, name); notesState.current = name; await loadNotes(); toast('Note renamed','ok'); break; }
        case 'afilter': state.af = b.dataset.v; R('history'); break;
        case 'copyblock': { const pre = b.closest('pre'); if (pre) { const c = pre.cloneNode(true); c.querySelector('.cpb')?.remove(); try { await navigator.clipboard.writeText(c.innerText); toast('Copied', 'ok'); } catch { toast('Copy failed', 'bad'); } } break; }
        case 'approve': case 'deny': {
          const rid = b.dataset.run;
          for (const mm of S.msgs) if (mm.approval && String(mm.approval.runId) === String(rid)) mm.approval = null;
          await api.approve(rid, b.dataset.action === 'approve');
          S.msgs.forEach(mm => drawM(mm));
          toast(b.dataset.action === 'approve' ? 'Approved' : 'Denied');
          break;
        }
        case 'delnote': if (!notesState.current || !confirm('Move this note to the Recycle Bin?')) break; await api.deleteNote(notesState.current); notesState.current = null; notesState.draft = ''; await loadNotes(); toast('Note deleted'); break;
      }
    })().catch(notify);
  }, true);


  const notesState = { list: [], current: null, draft: '', query: '', preview: false, backlinks: [], modified: '', hits: [], dirty: false };
  async function loadNotes() {
    notesState.list = await api.listNotes();
    notesState.hits = notesState.query && notesState.query.trim().length >= 2 ? await api.searchNotes(notesState.query.trim()).catch(() => []) : [];
    if (notesState.current && !notesState.list.some(n => n.name === notesState.current)) { notesState.current = null; notesState.draft = ''; }
    if (S.view === 'notes') R('notes');
  }
  async function openNote(name) {
    const n = await api.readNote(name);
    notesState.current = n.name; notesState.draft = n.content; notesState.preview = false; notesState.modified = n.modified || ''; notesState.dirty = false;
    notesState.backlinks = await api.noteBacklinks(n.name).catch(() => []);
    R('notes');
  }
  function mdInline(t) {
    return t
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*\n]+)\*/g, '<em>$1</em>')
      .replace(/(^|[^\w#])#([A-Za-z][\w-]*)/g, '$1<button type="button" class="nvlink" data-action="tagfilter" data-value="$2" style="color:var(--am);background:none;border:0;padding:0;font:inherit;cursor:pointer">#$2</button>');
  }
  function renderNote(text) {
    const link = (target, label) => {
      const t = String(target).trim();
      const tl = t.toLowerCase();
      const hit = notesState.list.find(n => n.name.toLowerCase() === tl || n.name.toLowerCase() === tl + '.md' || n.name.toLowerCase().replace(/\.md$/i, '') === tl);
      const name = hit ? hit.name : (/\.md$/i.test(t) ? t : t + '.md');
      return `<button type="button" class="nvlink" data-action="note" data-name="${esc(name)}" style="color:var(--am);background:none;border:0;padding:0;font:inherit;text-decoration:underline;cursor:pointer">${esc(label || t)}</button>`;
    };
    const blocks = String(text).split(/\r?\n/);
    let html = '', inList = false;
    const closeList = () => { if (inList) { html += '</ul>'; inList = false; } };
    for (const line of blocks) {
      const l = line.trimEnd();
      const wl = l.replace(/\[\[([^\]\n|]+?)(?:\|([^\]\n]+))?\]\]/g, (m, t, lab) => link(t, lab));
      if (/^#{1,4}\s/.test(l)) { closeList(); const lv = l.match(/^#+/)[0].length; const tag = 'h' + Math.min(lv + 2, 6); html += `<${tag} style="margin:10px 0 4px">${mdInline(wl.replace(/^#+\s*/, ''))}</${tag}>`; }
      else if (/^[-*]\s+/.test(l)) { if (!inList) { html += '<ul style="margin:4px 0;padding-left:20px">'; inList = true; } html += `<li>${mdInline(wl.replace(/^[-*]\s+/, ''))}</li>`; }
      else if (/^>\s?/.test(l)) { closeList(); html += `<blockquote style="border-left:2px solid var(--ln);margin:6px 0;padding:2px 10px;color:var(--dim)">${mdInline(wl.replace(/^>\s?/, ''))}</blockquote>`; }
      else if (!l.trim()) { closeList(); }
      else { closeList(); html += `<p style="margin:4px 0">${mdInline(wl) || '&nbsp;'}</p>`; }
    }
    closeList();
    return html;
  }

  const eic = d => `<span class="eic"><svg viewBox="0 0 24 24"><path d="${d}"/></svg></span>`;
  function drawNotes() {
    const needle = (notesState.query || '').toLowerCase();
    const list = notesState.list.filter(n => !needle || n.name.toLowerCase().includes(needle) || (n.tags || []).some(t => t.includes(needle)));
    return head('Notes', 'Plain markdown files in your Flint vault.', 'Local vault')
      + `<div class="fl" style="margin-bottom:12px"><button class="btn p" data-action="newnote">New note</button><button class="btn" data-action="todaynote">Today</button><button class="btn" data-action="openvault">Open vault</button><input class="sb" id="notesq" placeholder="Filter notes" value="${esc(notesState.query)}" style="max-width:240px"></div>`
      + `<div class="two"><div class="pn" style="max-width:300px;align-self:start"><h3>Vault · ${list.length}</h3>${list.map(n => `<div class="row" style="cursor:pointer" data-action="note" data-name="${esc(n.name)}"><div>${esc(n.name)}<small>${(n.tags || []).map(t => '#' + esc(t)).join(' ')}</small></div></div>`).join('') || `<div class="empty">${eic('M7 3h7l4 4v14H7zM14 3v4h4M10 12h6M10 16h6')}<b>No notes yet</b><small>Notes are plain markdown files in your vault. Create one to get started.</small><button class="btn p" data-action="newnote">New note</button></div>`}${notesState.hits.length ? `<div class="pn" style="margin-top:10px"><h3>Content matches</h3>${notesState.hits.map(h => `<div class="row" style="cursor:pointer" data-action="note" data-name="${esc(h.name)}"><div>${esc(h.name)}<small>${esc(h.snippet)}</small></div></div>`).join('')}</div>` : ''}</div>`
      + `<div class="pn"><h3>${esc(notesState.current || 'No note selected')}</h3>${notesState.current ? `<small>${notesState.draft.trim() ? notesState.draft.trim().split(/\s+/).length + ' words' : 'empty'}${notesState.modified ? ' · edited ' + esc(new Date(notesState.modified).toLocaleString()) : ''}<span id="ndirty" style="color:var(--am)">${notesState.dirty ? ' · unsaved' : ''}</span></small>` : ''}${notesState.current ? (notesState.preview ? `<div class="noteprev">${renderNote(notesState.draft)}</div>` : `<textarea id="notebody" class="noteedit" spellcheck="false">${esc(notesState.draft)}</textarea>`) + `<div class="fl" style="margin-top:10px"><button class="btn p" data-action="savenote">Save</button><button class="btn" data-action="notepreview">${notesState.preview ? 'Edit' : 'Preview'}</button><button class="btn" data-action="renamenote">Rename</button><button class="btn" data-action="delnote">Delete</button></div>${notesState.backlinks.length ? `<div class="pn" style="margin-top:12px"><h3>Backlinks</h3>${notesState.backlinks.map(b => `<div class="row" style="cursor:pointer" data-action="note" data-name="${esc(b)}"><div>${esc(b)}</div></div>`).join('')}</div>` : ''}` : `<div class="empty">${eic('M12 3a9 9 0 100 18 9 9 0 000-18zM12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z')}<b>Nothing open</b><small>Pick a note from the vault, or create a new one.</small></div>`}</div></div>`;
  }

  if (api.onNotesChanged) api.onNotesChanged(() => { if (S.view === 'notes') loadNotes().catch(() => { }); });

  api.getConfig().then(x => { cfg = x; desktopConfig = x; G.model = x.model || G.model; mdl(); syncTrust(); }).catch(notify);

  const draws = new Map();
  const scheduleDraw = m => { if (draws.has(m)) return; draws.set(m, setTimeout(() => { draws.delete(m); drawM(m); }, 80)); };
  api.onAgentEvent(ev => {
    const m = S.msgs.find(x => x.runId === ev.runId) || S.msgs[S.msgs.length - 1];
    if (ev.type === 'approval') {
      if (m && m.c === 'k') { m.approval = { runId: ev.runId, text: ev.text || 'Approve this operation?' }; drawM(m); }
      return;
    }
    if (!m || m.c !== 'k') return;
    m.runId = ev.runId;
    if (ev.type === 'text') { m.stream = true; m.t = (m.t || '') + (ev.text || ''); scheduleDraw(m); }
    else if (ev.type === 'step') { m.th = false; m.status = ev.text || ''; scheduleDraw(m); }
    else if (ev.type === 'tool-start') {
      m.th = false; m.steps = m.steps || [];
      m.steps.push({ id: ev.id || String(m.steps.length), tool: ev.tool, command: ev.text || ev.tool, output: '', s: 1 });
      scheduleDraw(m);
    } else if (ev.type === 'tool-output') {
      m.steps = m.steps || [];
      let st = m.steps.find(x => x.id === ev.id);
      if (!st) { st = { id: ev.id, tool: ev.tool, command: ev.tool, output: '', s: 1 }; m.steps.push(st); }
      st.output = cap(st.output + (ev.text || ''));
      if (ev.stream === 'stderr') st.hasErr = true;
      scheduleDraw(m);
    } else if (ev.type === 'tool-end') {
      m.th = false; m.steps = m.steps || [];
      let st = m.steps.find(x => x.id === ev.id);
      if (!st) { st = { id: ev.id, tool: ev.tool, command: ev.tool, output: '', s: 1 }; m.steps.push(st); }
      if (!st.output && ev.result) st.output = cap(String(ev.result));
      st.exitCode = ev.exitCode; st.durationMs = ev.durationMs; st.s = ev.exitCode === 0 || ev.exitCode == null ? 2 : 3;
      drawM(m); if (S.view === 'control') { S.ex = m.steps; R('control'); }
    } else if (ev.type === 'error') { m.th = false; m.t = ev.text || 'Run failed'; drawM(m); S.busy = 0; setS('idle'); }
    else if (ev.type === 'done') {
      m.th = false; if (!m.t) m.t = ev.text || 'Completed.';
      drawM(m); S.busy = 0; setS('completed');
      api.getChats().then(x => { state.chats = x || []; if (S.view === 'assistant') R('assistant'); }).catch(() => { });
      if (S.view === 'history') activity();
    }
  });

  api.onKillHotkey(() => { S.busy = 0; setS('idle'); toast('Stopped. Child process trees terminated'); });

  async function desktopSaveKey() {
    const el = q('#gk'); const value = (el?.value || '').trim();
    if (!value) { setKeyStatus('Not connected. Paste your Groq API key first.', 'bad'); return; }
    setKeyStatus('Saving key…', '');
    try {
      const saved = await api.setApiKey(value);
      setKeyInfo({ hasKey: !!saved.hasKey, backend: saved.backend, encryptionAvailable: true });
      if (el) el.value = '';
      setKeyStatus('Key saved. Testing with Groq…', '');
      const result = await api.testKey();
      setKeyInfo({ hasKey: true, backend: saved.backend, encryptionAvailable: true });
      if (result.ok) { G.list = result.models || []; await persistModelChoice(); setKeyStatus(`Key saved · HTTP ${result.status} · ${result.count} models available.`, 'ok', new Date(result.at).toLocaleTimeString()); }
      else { setKeyStatus(result.message, 'bad', new Date(result.at).toLocaleTimeString()); }
      R('settings');
    } catch (e) {
      const msg = cleanIpcError(e);
      keyInfo.error = msg;
      setKeyStatus(msg, 'bad');
      R('settings');
    }
  }
  async function desktopTestKey() {
    setKeyStatus('Testing key with GET /models…', '');
    try {
      const result = await api.testKey();
      setKeyInfo({ hasKey: result.state !== 'not-connected', encryptionAvailable: true });
      if (result.ok) { G.list = result.models || []; await persistModelChoice(); setKeyStatus(`Key saved · HTTP ${result.status} · ${result.count} models available.`, 'ok', new Date(result.at).toLocaleTimeString()); }
      else { setKeyStatus(`${result.message}${result.status ? '' : ''}`, 'bad', new Date(result.at).toLocaleTimeString()); }
      R('settings');
    } catch (e) { setKeyStatus(cleanIpcError(e), 'bad'); R('settings'); }
  }
  async function desktopRemoveKey() {
    try {
      await api.removeApiKey();
      setKeyInfo({ hasKey: false, backend: 'Windows DPAPI (safeStorage)' });
      G.list = []; gStore(); mdl();
      setKeyStatus('Not connected. The encrypted key was removed.', '');
      R('settings');
    } catch (e) { setKeyStatus(cleanIpcError(e), 'bad'); R('settings'); }
  }
  window.__flintKeys = { save: desktopSaveKey, test: desktopTestKey, remove: desktopRemoveKey };
  window.__flintSubmitChat = submitChat;
  window.desktopKeyState = () => ({ hasKey: !!keyInfo.hasKey, hint: '', backend: keyInfo.backend || 'Windows DPAPI (safeStorage)' });

  let recorder = null;
  const stopMic = async () => {
    if (!recorder || recorder.state === 'inactive') return;
    const r = recorder; recorder = null;
    const done = new Promise(resolve => { r.addEventListener('stop', resolve, { once: true }); });
    r.stop();
    await done;
    S.mic = 0; q('#mic')?.classList.remove('on'); setS('idle');
    const blob = new Blob(r.chunks, { type: r.mimeType || 'audio/webm' });
    try {
      const text = await api.recordAndTranscribe(new Uint8Array(await blob.arrayBuffer()));
      if (text && text.trim()) await submitChat(text.trim());
    } catch (e) { notify(e); }
  };
  A.mic = async () => {
    if (recorder) { await stopMic(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      rec.chunks = []; rec.mimeType = rec.mimeType || 'audio/webm';
      rec.ondataavailable = e => { if (e.data.size) rec.chunks.push(e.data); };
      rec.onstop = () => stream.getTracks().forEach(t => t.stop());
      recorder = rec; S.mic = 1; setS('listening'); q('#mic')?.classList.add('on');
      rec.start();
      setTimeout(() => { if (recorder === rec) void stopMic(); }, 15_000);
    } catch (e) { notify(new Error('Microphone unavailable: ' + cleanIpcError(e))); setS('idle'); }
  };
  A.stop = async () => { await api.stopRun(); S.busy = 0; setS('idle'); };

  setInterval(() => {
    if (S.view === 'monitor') monitor().catch(() => { });
    if (S.view === 'apps') apps().catch(() => { });
    if (S.view === 'control') screenshot().catch(() => { });
  }, 5000);
  window.__flintInternals = { monitor, apps, folder, activity, screenshot, go };

  try {
    if (!localStorage.getItem('flint.seen.v1')) {
      setTimeout(() => toast('Welcome to Flint — press Ctrl+K to ask anything, or ? for shortcuts', 'ok'), 1400);
      localStorage.setItem('flint.seen.v1', '1');
    }
  } catch (_) { }
})();
