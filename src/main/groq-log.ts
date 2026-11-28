import fs from 'node:fs/promises';
import path from 'node:path';
import type { GroqConnectionState } from '../shared/types';

export interface GroqStateSnapshot {
  state: GroqConnectionState;
  message: string;
  at: string;
  status: number | null;
  count: number;
}

const now = () => new Date().toISOString();

/** Append one timestamped line to a log file, swallowing IO errors. */
export async function appendLogLine(file: string, message: string): Promise<void> {
  try {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.appendFile(file, `[${now()}] ${message}\n`, 'utf8');
  } catch { }
}

/** Serialize a Groq state event as a single log line. */
export function groqEventLine(event: string, data: Record<string, unknown>): string {
  return JSON.stringify({ event, ...data });
}

/** Scan the tail of the log for the most recent 'models' state event. */
export async function readLastGroqState(logPath: string): Promise<GroqStateSnapshot | null> {
  try {
    const text = await fs.readFile(logPath, 'utf8');
    const lines = text.split(/\r?\n/).filter(Boolean).slice(-50);
    for (let i = lines.length - 1; i >= 0; i--) {
      const raw = lines[i].replace(/^\[[^\]]+\]\s*/, '');
      try {
        const d = JSON.parse(raw);
        if (d.state && d.event === 'models') {
          return {
            state: d.state,
            message: String(d.message || ''),
            at: String(d.at || lines[i].match(/^\[([^\]]+)\]/)?.[1] || ''),
            status: typeof d.status === 'number' ? d.status : null,
            count: Number(d.count) || 0
          };
        }
      } catch { }
    }
  } catch { }
  return null;
}
