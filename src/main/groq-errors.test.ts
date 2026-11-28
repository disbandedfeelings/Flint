import test from 'node:test';
import assert from 'node:assert/strict';
import { groqErrorMessage } from './groq-errors';

const res = (status: number, body: unknown = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

test('maps 401 to a key-rejected message', async () => {
  assert.match(await groqErrorMessage(res(401, { error: { message: 'bad key' } })), /Key rejected \(401\)/);
});

test('maps 429 to a rate-limit message', async () => {
  assert.match(await groqErrorMessage(res(429)), /Rate limited \(429\)/);
});

test('maps 403 and 404 with context', async () => {
  assert.match(await groqErrorMessage(res(403)), /denied this request \(403\)/);
  assert.match(await groqErrorMessage(res(404, { error: { message: 'model x' } })), /not found \(404\): model x/);
});

test('falls back to HTTP status for other failures and bad JSON', async () => {
  assert.match(await groqErrorMessage(res(500)), /Groq request failed \(500\)/);
  const broken = new Response('not json', { status: 502 });
  assert.match(await groqErrorMessage(broken), /Groq request failed \(502\)/);
});
