import test from 'node:test';
import assert from 'node:assert/strict';
import { ChannelRegistry } from './ipc-registry';
import { registerIpc } from './security';
import { registerAppIpc } from './app-ipc';
import { INVOKE_CHANNELS } from '../shared/channels';

function productionRegistry() {
  const calls: string[] = [];
  const registry = new ChannelRegistry((channel) => { calls.push(channel); });
  registerIpc({} as any, () => null, registry);
  registerAppIpc(registry, {
    runtime: {} as any,
    data: {} as any,
    agent: () => null,
    scheduler: () => null,
    notes: {} as any,
    win: () => null
  });
  return { registry, calls };
}

test('every invoke channel is registered exactly once', () => {
  const { registry, calls } = productionRegistry();
  assert.equal(new Set(calls).size, calls.length, 'duplicate channel registration detected');
  assert.equal(calls.length, INVOKE_CHANNELS.length, 'registered channel count differs from the contract');
  assert.deepEqual([...calls].sort(), [...INVOKE_CHANNELS].sort());
  registry.assertComplete(INVOKE_CHANNELS);
});

test('ChannelRegistry rejects a duplicate before touching ipcMain', () => {
  const calls: string[] = [];
  const registry = new ChannelRegistry((channel) => { calls.push(channel); });
  registry.handle('config:get', () => 1);
  assert.throws(() => registry.handle('config:get', () => 2), /Duplicate IPC channel registration: config:get/);
  assert.deepEqual(calls, ['config:get']);
});

test('ChannelRegistry reports missing and unexpected channels', () => {
  const registry = new ChannelRegistry(() => { });
  registry.handle('config:get', () => 1);
  assert.deepEqual(registry.missing(['config:get', 'agent:run']), ['agent:run']);
  assert.deepEqual(registry.extra(['config:get']), []);
  assert.throws(() => registry.assertComplete(['config:get', 'agent:run']), /missing: agent:run/);
  assert.throws(() => registry.assertComplete([]), /unexpected: config:get/);
});

test('the shared channel contract has no duplicates', () => {
  assert.equal(new Set(INVOKE_CHANNELS).size, INVOKE_CHANNELS.length);
});
