import type { BrowserWindow, IpcMainInvokeEvent } from 'electron';
import type { ChannelRegistry } from './ipc-registry';
import type { SecurityRuntime } from './security';
import type { LocalData } from './data';
import type { Agent } from './agent';
import type { Scheduler } from './scheduler';
import { shell } from 'electron';
import type { NotesStore } from './notes';
import { NOTES_ROOT } from './notes';

export interface AppIpcDeps {
  runtime: SecurityRuntime;
  data: LocalData;
  agent: () => Agent | null;
  scheduler: () => Scheduler | null;
  notes: NotesStore;
  win: () => BrowserWindow | null;
}

/**
 * Channels that need the agent, chat storage or workflow scheduler. Kept in a
 * separate function from SecurityRuntime's registerIpc so the whole invoke
 * surface can be registered into a test registry and checked for duplicates.
 */
export function registerAppIpc(registry: ChannelRegistry, deps: AppIpcDeps): void {
  const { runtime, data, notes, win } = deps;
  const trusted = (event: IpcMainInvokeEvent) => { if (event.sender !== win()?.webContents) throw new Error('Unauthorized IPC sender') };
  registry.handle('groq:models', async (event) => { trusted(event); return runtime.models() });
  registry.handle('agent:run', async (event, prompt, id) => {
    trusted(event);
    if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 20000) throw new Error('Invalid prompt');
    const agent = deps.agent(); if (!agent) throw new Error('Flint is still starting up');
    return typeof id === 'string' && /^[\w-]{1,180}$/.test(id) ? agent.run(prompt, id) : agent.run(prompt);
  });
  registry.handle('agent:stop', async (event) => { trusted(event); await deps.agent()?.stop() });
  registry.handle('chats:list', async (event) => { trusted(event); return data.chats() });
  registry.handle('chats:save-message', async (event, id, role, content) => { trusted(event); return data.saveMessage(String(id), role, content) });
  registry.handle('chats:delete', async (event, id) => { trusted(event); return data.deleteChat(String(id)) });
  registry.handle('workflows:list', async (event) => { trusted(event); return data.workflows() });
  registry.handle('workflows:save', async (event, wf) => { trusted(event); return data.saveWorkflow(wf) });
  registry.handle('workflows:delete', async (event, id) => { trusted(event); return data.deleteWorkflow(String(id)) });
  registry.handle('workflows:run', async (event, id) => { trusted(event); const scheduler = deps.scheduler(); if (!scheduler) throw new Error('Scheduler is still starting up'); return scheduler.run(String(id)) });
  registry.handle('notes:list', async (event) => { trusted(event); return notes.list() });
  registry.handle('notes:read', async (event, name) => { trusted(event); return notes.read(String(name)) });
  registry.handle('notes:write', async (event, name, content) => { trusted(event); return notes.write(String(name), content) });
  registry.handle('notes:delete', async (event, name) => { trusted(event); return notes.remove(String(name)) });
  registry.handle('notes:rename', async (event, from, to) => { trusted(event); return notes.rename(String(from), String(to)) });
  registry.handle('notes:search', async (event, query) => { trusted(event); return notes.search(String(query)) });
  registry.handle('notes:backlinks', async (event, name) => { trusted(event); return notes.backlinks(String(name)) });
  registry.handle('notes:today', async (event) => { trusted(event); return notes.today() });
  registry.handle('notes:reveal', async (event) => { trusted(event); await notes.ensure(); return shell.openPath(NOTES_ROOT); });
}
