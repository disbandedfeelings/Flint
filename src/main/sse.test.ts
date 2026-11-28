import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSseChunk } from './sse';

const chunk = (delta: unknown) => `data: ${JSON.stringify({ choices: [{ delta }] })}\n\n`;

test('accumulates content deltas across lines', () => {
  const raw = chunk({ content: 'Hello' }) + chunk({ content: ' world' });
  const out = parseSseChunk(raw);
  assert.equal(out.content, 'Hello world');
  assert.equal(out.calls.size, 0);
});

test('ignores [DONE] and non-data lines', () => {
  const raw = 'event: ping\n\n' + chunk({ content: 'x' }) + 'data: [DONE]\n\n';
  assert.equal(parseSseChunk(raw).content, 'x');
});

test('assembles streamed tool calls by index', () => {
  const raw =
    chunk({ tool_calls: [{ index: 0, id: 'call_1', function: { name: 'read', arguments: '' } }] }) +
    chunk({ tool_calls: [{ index: 0, function: { arguments: '{"pa' } }] }) +
    chunk({ tool_calls: [{ index: 0, function: { arguments: 'th":"a.txt"}' } }] });
  const out = parseSseChunk(raw);
  const call = out.calls.get(0)!;
  assert.equal(call.id, 'call_1');
  assert.equal(call.function.name, 'read');
  assert.equal(call.function.arguments, '{"path":"a.txt"}');
});

test('survives malformed JSON payloads', () => {
  const out = parseSseChunk('data: {not json}\n\ndata: {"choices":[{"delta":{"content":"ok"}}]}\n\n');
  assert.equal(out.content, 'ok');
});
