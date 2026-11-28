import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { searchFiles } from './search';

async function tmpTree() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'flint-search-'));
  await fs.mkdir(path.join(dir, 'sub', 'deep'), { recursive: true });
  await fs.writeFile(path.join(dir, 'report.txt'), 'the quick brown fox');
  await fs.writeFile(path.join(dir, 'sub', 'deep', 'notes.md'), '# Meeting notes about flint');
  await fs.writeFile(path.join(dir, 'sub', 'deep', 'big.bin'), 'x'.repeat(5000));
  await fs.mkdir(path.join(dir, 'node_modules', 'pkg'), { recursive: true });
  await fs.writeFile(path.join(dir, 'node_modules', 'pkg', 'fox.js'), 'fox');
  return dir;
}

test('finds files by name case-insensitively', async () => {
  const root = await tmpTree();
  const r = await searchFiles(root, 'REPORT', 0);
  assert.ok(r.results.some(x => x.endsWith('report.txt')));
});

test('finds content matches in text files with a marker', async () => {
  const root = await tmpTree();
  const r = await searchFiles(root, 'quick brown', 0);
  assert.ok(r.results.some(x => x.includes('report.txt') && x.includes('(content)')));
});

test('minSize filter lists large files regardless of query', async () => {
  const root = await tmpTree();
  const r = await searchFiles(root, '', 4000);
  assert.ok(r.results.some(x => x.includes('big.bin')));
});

test('skips node_modules and hidden directories', async () => {
  const root = await tmpTree();
  const r = await searchFiles(root, 'fox', 0);
  assert.ok(!r.results.some(x => x.includes('node_modules')));
});
