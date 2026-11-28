import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { extractLinks, extractTags, NotesStore } from './notes';

async function tmpVault() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'flint-notes-'));
  return { dir, store: new NotesStore(dir) };
}

test('extractTags finds hashtags and ignores duplicates', () => {
  assert.deepEqual(extractTags('# Title\nSome #idea and #Idea again\n#123 not a tag'), ['idea']);
  assert.deepEqual(extractTags('no tags here'), []);
});

test('write/read round-trips a note', async () => {
  const { store } = await tmpVault();
  await store.write('Hello.md', '# Hello\n\nBody text #draft');
  const note = await store.read('Hello.md');
  assert.equal(note.content, '# Hello\n\nBody text #draft');
  assert.deepEqual(note.tags, ['draft']);
  assert.ok(note.size > 0);
});

test('list returns markdown notes sorted by name with tags', async () => {
  const { dir, store } = await tmpVault();
  await store.write('b.md', '# B\n#taggy');
  await store.write('a.md', '# A');
  await fs.writeFile(path.join(dir, 'ignored.txt'), 'not a note');
  const list = await store.list();
  assert.deepEqual(list.map(n => n.name), ['a.md', 'b.md']);
  assert.deepEqual(list[1].tags, ['taggy']);
});

test('notes in subfolders are listed with relative names', async () => {
  const { store } = await tmpVault();
  await store.write('projects/roadmap.md', '# Roadmap');
  const list = await store.list();
  assert.equal(list[0].name, 'projects/roadmap.md');
});

test('rejects path traversal, missing extension and reserved names', async () => {
  const { store } = await tmpVault();
  for (const bad of ['../escape.md', 'a/../../b.md', 'noext', 'CON.md', 'notes.txt', '', 42]) {
    await assert.rejects(() => store.read(bad as any), /Invalid note name|Note name is required|must be .md/);
  }
});

test('rename moves a note and rejects escaping targets', async () => {
  const { store } = await tmpVault();
  await store.write('old.md', '# Old');
  await store.rename('old.md', 'new name.md');
  assert.equal((await store.read('new name.md')).content, '# Old');
  await assert.rejects(() => store.list().then(() => store.rename('new name.md', '../x.md')), /Invalid note name/);
});

test('oversized content is rejected', async () => {
  const { store } = await tmpVault();
  await assert.rejects(() => store.write('big.md', 'x'.repeat(2 * 1024 * 1024 + 1)), /2 MB/);
});

test('delete validates the name before touching the shell', async () => {
  const { store } = await tmpVault();
  await assert.rejects(() => store.remove('../x.md'), /Invalid note name/);
});

test('extractLinks parses wikilinks with aliases and ignores plain brackets', () => {
  assert.deepEqual(extractLinks('See [[Other Note]] and [[Alias|display]] plus [not a link]'), ['Other Note', 'Alias']);
  assert.deepEqual(extractLinks('no links'), []);
});

test('search matches note names and content with snippets', async () => {
  const { store } = await tmpVault();
  await store.write('alpha.md', '# Alpha\nThe quick brown fox.');
  await store.write('beta.md', '# Beta\nNothing relevant.');
  const byName = await store.search('alpha');
  assert.equal(byName[0].name, 'alpha.md');
  const byContent = await store.search('brown fox');
  assert.equal(byContent[0].name, 'alpha.md');
  assert.ok(byContent[0].snippet.includes('brown fox'));
  await assert.rejects(() => store.search('  '), /required/);
});

test('backlinks finds notes linking to a target', async () => {
  const { store } = await tmpVault();
  await store.write('index.md', '# Index\nLinks to [[Target Note]] here.');
  await store.write('other.md', '# Other\nMentions target note in prose only.');
  await store.write('Target Note.md', '# Target');
  const links = await store.backlinks('Target Note');
  assert.deepEqual(links, ['index.md']);
  assert.deepEqual(await store.backlinks(''), []);
});

test('today creates and reuses the daily note', async () => {
  const { store } = await tmpVault();
  const first = await store.today();
  const expected = new Date().toISOString().slice(0, 10) + '.md';
  assert.equal(first.name, expected);
  assert.ok(first.content.startsWith('# ' + expected.replace(/\.md$/i, '')));
  await store.write(expected, '# Edited');
  const second = await store.today();
  assert.equal(second.content, '# Edited');
});
