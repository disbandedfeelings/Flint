#!/usr/bin/env node
/**
 * Verify the IPC contract stays consistent across the three places it lives:
 *  1. src/shared/channels.ts        — INVOKE_CHANNELS (the contract)
 *  2. src/preload/index.ts          — invoke('channel', ...) calls
 *  3. docs/ipc-channels.md          — generated reference doc
 * Exits non-zero on any mismatch.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');

const contract = [...read('src/shared/channels.ts').matchAll(/'([a-z][a-z0-9-]*:[a-z0-9-]+)'/g)].map(m => m[1]);
const preload = [...read('src/preload/index.ts').matchAll(/invoke\('([a-z][a-z0-9-]*:[a-z0-9-]+)'/g)].map(m => m[1]);
const doc = read('docs/ipc-channels.md');

const uniq = a => [...new Set(a)];
const diff = (a, b) => a.filter(x => !b.includes(x));
const problems = [];

if (uniq(contract).length !== contract.length) problems.push('duplicate entries in INVOKE_CHANNELS');
for (const c of diff(contract, preload)) problems.push(`channel in contract but not invoked by preload: ${c}`);
for (const c of diff(preload, contract)) problems.push(`channel invoked by preload but missing from contract: ${c}`);
for (const c of contract) if (!doc.includes('`' + c + '`')) problems.push(`channel missing from docs/ipc-channels.md: ${c}`);

if (problems.length) {
  console.error('Channel parity check failed:');
  for (const p of problems) console.error(' - ' + p);
  process.exit(1);
}
console.log(`Channel parity OK: ${contract.length} channels consistent across contract, preload and docs.`);
