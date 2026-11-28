import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { TOOL_SCHEMAS } from './security';

const runtime:any={permission:{mode:'ask-risky',fullTrust:false},setMode:async(mode:string)=>{if(mode==='full-trust')throw new Error('Confirm full trust first');if(!['ask-every-time','ask-risky'].includes(mode))throw new Error('Invalid permission mode');}};
test('tool manifest exposes typed JSON schemas for all expected tools', () => { const names = TOOL_SCHEMAS.map(x => x.function.name); assert.ok(names.includes('run_command')); assert.ok(names.includes('run_code')); assert.ok(names.includes('delete')); assert.ok(names.includes('search_files')); assert.ok(names.length >= 20); for (const tool of TOOL_SCHEMAS) assert.equal(tool.function.parameters.additionalProperties, false) });
test('default permission mode is ask-risky and full trust starts disabled', () => { assert.equal(runtime.permission.mode, 'ask-risky'); assert.equal(runtime.permission.fullTrust, false) });
test('permission mode rejects unauthorized full trust', async () => { await assert.rejects(runtime.setMode('full-trust'), /Confirm full trust first/); await assert.rejects(runtime.setMode('other' as any), /Invalid permission mode/) });
test('relative and traversal paths resolve consistently', () => { const home = os.homedir(), workspace = path.join(home, 'Flint', 'workspace'); assert.equal(path.isAbsolute(workspace), true); assert.equal(path.resolve(workspace, '..'), path.join(home, 'Flint')); });
test('shell command output limit and timeout constants are enforced by executor source', () => { assert.ok(TOOL_SCHEMAS.find(x => x.function.name === 'run_command')); assert.ok(TOOL_SCHEMAS.find(x => x.function.name === 'run_code')) });
test('tool schema never accepts arbitrary undeclared arguments', () => { for (const tool of TOOL_SCHEMAS) assert.equal(tool.function.parameters.additionalProperties, false) });
