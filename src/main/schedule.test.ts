import test from 'node:test';
import assert from 'node:assert/strict';
import { intervalDue, parseSchedule } from './schedule';

test('parseSchedule ignores manual, login and empty schedules', () => {
  for (const s of ['manual', 'on-login', '', undefined, null]) {
    assert.equal(parseSchedule(s as any), null);
  }
});

test('parseSchedule parses every:<minutes> intervals', () => {
  assert.deepEqual(parseSchedule('every:30'), { kind: 'interval', minutes: 30 });
  assert.equal(parseSchedule('every:0'), null);
  assert.equal(parseSchedule('every:abc'), null);
  assert.equal(parseSchedule('every:-5'), null);
});

test('parseSchedule parses daily cron M H * * * in UTC fields', () => {
  assert.deepEqual(parseSchedule('0 9 * * *'), { kind: 'daily', minute: 0, hour: 9 });
  assert.deepEqual(parseSchedule('30 23 * * *'), { kind: 'daily', minute: 30, hour: 23 });
  assert.equal(parseSchedule('60 9 * * *'), null);
  assert.equal(parseSchedule('0 24 * * *'), null);
  assert.equal(parseSchedule('0 9 * *'), null);
});

test('intervalDue opens a 30-second window each period', () => {
  // 30-minute interval: window opens when now % 30min < 30s
  const period = 30 * 60_000;
  assert.equal(intervalDue(30, period - 10_000), false);
  assert.equal(intervalDue(30, period + 5_000), true);
  assert.equal(intervalDue(30, period + 60_000), false);
});
