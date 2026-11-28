#!/usr/bin/env node
/** Regenerate docs/ipc-channels.md from src/shared/channels.ts. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = fs.readFileSync(path.join(root, 'src/shared/channels.ts'), 'utf8');
const channels = [...src.matchAll(/'([a-z][a-z0-9-]*:[a-z0-9-]+)'/g)].map(m => m[1]);
const out = `# IPC channel reference

Generated from \`src/shared/channels.ts\` by \`scripts/gen-ipc-docs.mjs\`.
Every channel is registered exactly once at startup; see
[ipc-contract.md](ipc-contract.md).

${channels.map(c => `- \`${c}\``).join('\n')}
`;
fs.writeFileSync(path.join(root, 'docs/ipc-channels.md'), out);
console.log(`Wrote ${channels.length} channels to docs/ipc-channels.md`);
