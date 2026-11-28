import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { LocalData } from './data';

async function tmpData() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'flint-data-'));
  return new LocalData(path.join(dir, 'data.json'));
}

test('chats round-trip with title and message cap', async () => {
  const data = await tmpData();
  await data.saveMessage('chat-1', 'user', 'hello there');
  await data.saveMessage('chat-1', 'assistant', 'hi!');
  const chats = await data.chats();
  assert.equal(chats.length, 1);
  assert.equal(chats[0].title, 'hello there');
  assert.equal(chats[0].messages.length, 2);
  await data.deleteChat('chat-1');
  assert.equal((await data.chats()).length, 0);
});

test('saveMessage validates ids, roles and content size', async () => {
  const data = await tmpData();
  await assert.rejects(() => data.saveMessage('bad id!', 'user', 'x'), /Invalid/);
  await assert.rejects(() => data.saveMessage('ok-id', 'system' as any, 'x'), /Invalid/);
  await assert.rejects(() => data.saveMessage('ok-id', 'user', 'x'.repeat(20001)), /Invalid/);
});

test('workflows validate shape and persist schedule', async () => {
  const data = await tmpData();
  await assert.rejects(() => data.saveWorkflow({ name: '', prompts: [] }), /Invalid/);
  await assert.rejects(() => data.saveWorkflow({ name: 'x', prompts: 'nope' }), /Invalid/);
  const id = await data.saveWorkflow({ name: 'Briefing', prompts: ['step one'], schedule: '0 9 * * *' });
  const wf = await data.workflow(id);
  assert.equal(wf.name, 'Briefing');
  assert.equal(wf.schedule, '0 9 * * *');
  await data.deleteWorkflow(id);
  assert.equal(await data.workflow(id), undefined);
});

test('chat history is capped at 50 entries', async () => {
  const data = await tmpData();
  for (let i = 0; i < 55; i++) await data.saveMessage(`c${i}`, 'user', `m${i}`);
  assert.equal((await data.chats()).length, 50);
});
