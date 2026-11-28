import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { appendJournalEntry, latestJournalEntry, readJournal, removeJournalEntry } from './journal';

async function tmpFile() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'flint-journal-'));
  return path.join(dir, 'undo-journal.json');
}

test('readJournal returns empty for missing and corrupt files', async () => {
  const file = await tmpFile();
  assert.deepEqual(await readJournal(file), []);
  await fs.writeFile(file, '{broken');
  assert.deepEqual(await readJournal(file), []);
});

test('append and latest round-trip entries', async () => {
  const file = await tmpFile();
  await appendJournalEntry(file, { id: 'a', moves: [{ from: 'x', to: 'y' }], at: 't1' });
  await appendJournalEntry(file, { id: 'b', moves: [{ from: 'p', to: 'q' }], at: 't2' });
  const latest = await latestJournalEntry(file);
  assert.equal(latest?.id, 'b');
  assert.equal((await readJournal(file)).length, 2);
});

test('journal is capped at 100 entries', async () => {
  const file = await tmpFile();
  for (let i = 0; i < 105; i++) await appendJournalEntry(file, { id: String(i), moves: [], at: 't' });
  const entries = await readJournal(file);
  assert.equal(entries.length, 100);
  assert.equal(entries[0].id, '5');
});

test('removeJournalEntry deletes only the matching id', async () => {
  const file = await tmpFile();
  await appendJournalEntry(file, { id: 'a', moves: [], at: 't' });
  await appendJournalEntry(file, { id: 'b', moves: [], at: 't' });
  await removeJournalEntry(file, 'a');
  const entries = await readJournal(file);
  assert.deepEqual(entries.map(x => x.id), ['b']);
  assert.equal(await latestJournalEntry(file).then(x => x?.id), 'b');
});
