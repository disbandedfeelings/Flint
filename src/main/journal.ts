import fs from 'node:fs/promises';
import path from 'node:path';

export interface JournalMove { from: string; to: string }
export interface JournalEntry { id: string; moves: JournalMove[]; at: string }

const MAX_ENTRIES = 100;

/** Read all journal entries; missing/corrupt files yield an empty list. */
export async function readJournal(file: string): Promise<JournalEntry[]> {
  try {
    const j = JSON.parse(await fs.readFile(file, 'utf8'));
    return Array.isArray(j.entries) ? j.entries.filter((x: any) => x && typeof x.id === 'string' && Array.isArray(x.moves)) : [];
  } catch { return []; }
}

/** Append an entry, keeping only the most recent MAX_ENTRIES. */
export async function appendJournalEntry(file: string, entry: JournalEntry): Promise<void> {
  const entries = await readJournal(file);
  entries.push(entry);
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  await fs.writeFile(tmp, JSON.stringify({ entries: entries.slice(-MAX_ENTRIES) }), 'utf8');
  await fs.rename(tmp, file);
}

/** Remove an entry by id and persist the remaining journal. */
export async function removeJournalEntry(file: string, id: string): Promise<void> {
  const entries = (await readJournal(file)).filter(x => x.id !== id);
  await fs.writeFile(file, JSON.stringify({ entries }), 'utf8');
}

/** Find the most recent entry, or null when the journal is empty. */
export async function latestJournalEntry(file: string): Promise<JournalEntry | null> {
  const entries = await readJournal(file);
  return entries.length ? entries[entries.length - 1] : null;
}
