import fs from 'node:fs/promises';
import path from 'node:path';

/** Read a JSON file, returning `fallback` when missing or corrupt. */
export async function readJsonFile<T = any>(file: string, fallback: T): Promise<T> {
  try { return JSON.parse(await fs.readFile(file, 'utf8')); } catch { return fallback; }
}

/** Write JSON atomically: temp file in the same dir, then rename. */
export async function writeJsonAtomic(file: string, data: unknown): Promise<void> {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmp, file);
}
