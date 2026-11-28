import path from 'node:path';
import fs from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { execFile } from 'node:child_process';

const str = (o: Record<string, any>, key: string): string => {
  const v = o[key];
  if (typeof v !== 'string' || !v.trim() || v.length > 16_000) throw new Error(`Invalid ${key}`);
  return v;
};

const EXTENSIONS: Record<string, string> = { python: '.py', node: '.js', javascript: '.js', powershell: '.ps1', batch: '.bat' };

function has(cmd: string): Promise<boolean> {
  return new Promise(resolve => { execFile('where.exe', [cmd], { timeout: 4000 }, (e: any) => resolve(!e)); });
}

export interface PreparedCode { command: string; dir: string }

/**
 * Write the requested code into a fresh scratch dir under the workspace and
 * return the shell command that executes it. Supported languages: Python,
 * Node, PowerShell, batch.
 */
export async function prepareCodeFile(a: Record<string, any>, root: string): Promise<PreparedCode> {
  const dir = path.join(root, randomUUID());
  await fs.mkdir(dir, { recursive: true });
  const language = String(a.language || 'python').toLowerCase();
  const code = str(a, 'code');
  const ext = EXTENSIONS[language];
  if (!ext) throw new Error('Supported languages: Python, Node, PowerShell, batch');
  const file = path.join(dir, 'main' + ext);
  await fs.writeFile(file, code, 'utf8');
  if (language === 'python') {
    if (await has('python')) return { command: `python "${file}"`, dir };
    if (await has('py')) return { command: `py -3 "${file}"`, dir };
    throw new Error('Python is not installed or not on PATH. Install Python and try again.');
  }
  if (language === 'node' || language === 'javascript') {
    if (!(await has('node'))) throw new Error('Node.js is not installed or not on PATH.');
    return { command: `node "${file}"`, dir };
  }
  if (language === 'powershell') {
    const exe = (await has('pwsh')) ? 'pwsh' : 'powershell.exe';
    return { command: `${exe} -NoProfile -ExecutionPolicy Bypass -File "${file}"`, dir };
  }
  return { command: `cmd /d /c "${file}"`, dir };
}
