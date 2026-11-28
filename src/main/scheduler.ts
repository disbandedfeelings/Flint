import { Agent } from './agent';
import { LocalData } from './data';
import { SecurityRuntime } from './security';
import { intervalDue, parseSchedule } from './schedule';

export class Scheduler {
  private timer: NodeJS.Timeout | null = null;
  private active = new Set<string>();
  constructor(private data: LocalData, private agent: Agent, private runtime: SecurityRuntime) { }
  async start() { await this.runLoginWorkflows(); this.timer = setInterval(() => void this.tick(), 30_000); }
  stop() { if (this.timer) clearInterval(this.timer); this.timer = null; }
  private async runLoginWorkflows() { for (const wf of await this.data.workflows()) { if (wf.enabled && wf.schedule === 'on-login') void this.run(wf.id) } }
  private async tick() {
    const minute = new Date().toISOString().slice(0, 16);
    for (const wf of await this.data.workflows()) {
      if (!wf.enabled) continue;
      const parsed = parseSchedule(wf.schedule);
      if (!parsed) continue;
      if (parsed.kind === 'interval') { if (intervalDue(parsed.minutes)) void this.run(wf.id); continue; }
      const d = new Date();
      if (d.getUTCMinutes() === parsed.minute && d.getUTCHours() === parsed.hour && minute !== this.lastCron.get(wf.id)) {
        this.lastCron.set(wf.id, minute);
        void this.run(wf.id);
      }
    }
  }
  private lastCron = new Map<string, string>();
  async run(id: string) { if (this.active.has(id)) return; this.active.add(id); try { const wf = await this.data.workflow(id); if (!wf || !wf.enabled) return; for (const prompt of wf.prompts) { await this.runtime.audit('workflow_step', { workflow: wf.name, prompt }, { status: 'started' }, null, 0); await this.agent.run(prompt, `workflow-${id}-${Date.now()}`) } } catch (e) { await this.runtime.audit('workflow', { id }, { error: e instanceof Error ? e.message : 'failed' }, 1, 0) } finally { this.active.delete(id) } }
}
