import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import {
  MAX_OUTPUT,
  MAX_RUN_TIMEOUT,
  WORKSPACE_ROOT,
  TOOL_SCHEMAS,
  resolveToolPath,
  isUnder,
  classifyRisky,
  capOutput,
  clampTimeout,
  killProcessTree,
  validateGroqKey
} from './security';

test('tool paths expand ~ and resolve relative paths against home', () => {
  assert.equal(resolveToolPath('~'), path.resolve(os.homedir()));
  assert.equal(resolveToolPath('~/Flint'), path.resolve(os.homedir(), 'Flint'));
  assert.equal(resolveToolPath('Downloads'), path.resolve(os.homedir(), 'Downloads'));
  assert.equal(resolveToolPath(path.join(os.homedir(), 'x')), path.resolve(os.homedir(), 'x'));
  assert.throws(() => resolveToolPath('bad\u0000path'), /Invalid path/);
  assert.throws(() => resolveToolPath('   '), /Path is required/);
});

test('workspace containment is slash-safe and does not match prefixes', () => {
  assert.equal(isUnder(path.join(WORKSPACE_ROOT, 'task', 'file.txt'), WORKSPACE_ROOT), true);
  assert.equal(isUnder(WORKSPACE_ROOT, WORKSPACE_ROOT), true);
  assert.equal(isUnder(path.join(os.homedir(), 'Downloads', 'file.txt'), WORKSPACE_ROOT), false);
  assert.equal(isUnder(WORKSPACE_ROOT + '-evil', WORKSPACE_ROOT), false);
  assert.equal(isUnder(path.join(WORKSPACE_ROOT, '..', 'outside'), WORKSPACE_ROOT), false);
  if (process.platform === 'win32') assert.equal(isUnder(WORKSPACE_ROOT.toUpperCase(), WORKSPACE_ROOT), true);
});

test('risky classification protects writes outside the workspace', () => {
  const inside = path.join(WORKSPACE_ROOT, 'task', 'a.txt');
  const outside = path.join(os.homedir(), 'Desktop', 'a.txt');
  assert.equal(classifyRisky('read_file', { path: outside }), false);
  assert.equal(classifyRisky('list_processes', {}), false);
  assert.equal(classifyRisky('get_system_info', {}), false);
  assert.equal(classifyRisky('write_file', { path: inside, text: 'x' }), false);
  assert.equal(classifyRisky('write_file', { path: outside, text: 'x' }), true);
  assert.equal(classifyRisky('copy', { path: inside, target: outside }), true);
  assert.equal(classifyRisky('copy', { path: inside, target: path.join(WORKSPACE_ROOT, 'b.txt') }), false);
  assert.equal(classifyRisky('delete', { path: inside }), true);
  assert.equal(classifyRisky('run_command', { command: 'dir' }), true);
  assert.equal(classifyRisky('run_code', { code: 'print(1)', language: 'python' }), true);
  assert.equal(classifyRisky('kill_process', { pid: 123 }), true);
  assert.equal(classifyRisky('launch_app', { name: 'Spotify' }), false);
  assert.equal(classifyRisky('launch_app', { name: 'Spotify', action: 'close' }), true);
  assert.equal(classifyRisky('open_path', { path: 'https://example.com' }), false);
  assert.equal(classifyRisky('open_path', { path: outside + '.exe' }), true);
});

test('output cap and timeout clamp enforce safety rails', () => {
  assert.equal(MAX_OUTPUT, 64 * 1024);
  const capped = capOutput('x'.repeat(MAX_OUTPUT + 100));
  assert.ok(capped.startsWith('x'.repeat(MAX_OUTPUT)));
  assert.ok(capped.endsWith('[Output truncated at 64 KB]'));
  assert.equal(capOutput('short'), 'short');
  assert.equal(clampTimeout(0, 30_000), 30_000);
  assert.equal(clampTimeout(500, 30_000), 1000);
  assert.equal(clampTimeout('5000', 30_000), 5000);
  assert.equal(clampTimeout(999_999, 30_000), MAX_RUN_TIMEOUT);
});

test('Groq key validation rejects malformed values before safeStorage', () => {
  assert.equal(validateGroqKey('  gsk_abcdefghijklmnopqrstuvwxyz  '), 'gsk_abcdefghijklmnopqrstuvwxyz');
  assert.throws(() => validateGroqKey(''), /Paste your Groq API key/);
  assert.throws(() => validateGroqKey('  '), /Paste your Groq API key/);
  assert.throws(() => validateGroqKey('gsk_abc defghijklmnopqrstuvwxyz'), /spaces or line breaks/);
  assert.throws(() => validateGroqKey('sk_abcdefghijklmnopqrstuvwxyz'), /starts with gsk_/);
  assert.throws(() => validateGroqKey('gsk_short'), /complete Groq key/);
});

test('tool schemas remain closed and complete', () => {
  const names = TOOL_SCHEMAS.map(x => x.function.name);
  assert.ok(names.includes('run_command'));
  assert.ok(names.includes('run_code'));
  assert.ok(names.includes('delete'));
  assert.ok(names.length >= 20);
  for (const tool of TOOL_SCHEMAS) assert.equal(tool.function.parameters.additionalProperties, false);
});

test('killProcessTree terminates a real Windows process tree within one second', { skip: process.platform !== 'win32' }, async () => {
  const child = spawn('cmd.exe', ['/d', '/s', '/c', 'ping -t 127.0.0.1'], { windowsHide: true, stdio: 'ignore' });
  assert.ok(child.pid);
  await once(child, 'spawn');
  await new Promise(r => setTimeout(r, 250));
  const closed = once(child, 'close');
  const started = Date.now();
  await killProcessTree(child.pid!);
  await Promise.race([
    closed,
    new Promise((_, reject) => setTimeout(() => reject(new Error('process tree still alive after 1s')), 1000))
  ]);
  assert.ok(Date.now() - started < 1500);
  assert.equal(child.exitCode !== null || child.signalCode !== null, true);
});
