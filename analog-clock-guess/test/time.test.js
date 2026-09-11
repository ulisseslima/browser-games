import test from 'node:test';
import assert from 'node:assert/strict';

import {
  circularDiff,
  formatBuffer,
  formatTime,
  fromHourMinute,
  normalizeTime,
  parseDigits,
  randomTimeAwayFrom,
  toHourMinute,
} from '../src/core/time.js';

test('normalizeTime wraps onto the dial in both directions', () => {
  assert.equal(normalizeTime(0), 0);
  assert.equal(normalizeTime(720), 0);
  assert.equal(normalizeTime(-1), 719);
  assert.equal(normalizeTime(721), 1);
});

test('circularDiff takes the short way around the 12 boundary', () => {
  // 12:02 is 2, 11:58 is 718.
  assert.equal(circularDiff(2, 718), 4);
  assert.equal(circularDiff(718, 2), 4);
  assert.equal(circularDiff(0, 360), 360, 'antipodal times are the maximum distance');
  assert.equal(circularDiff(100, 100), 0);
});

test('hour/minute conversion treats midnight as 12', () => {
  assert.deepEqual(toHourMinute(0), { hour: 12, minute: 0 });
  assert.deepEqual(toHourMinute(101), { hour: 1, minute: 41 });
  assert.equal(fromHourMinute(12, 0), 0);
  assert.equal(fromHourMinute(1, 41), 101);
  assert.equal(formatTime(101), '1:41');
  assert.equal(formatTime(0), '12:00');
});

test('parseDigits right-aligns the buffer', () => {
  assert.deepEqual(parseDigits('0141'), { ok: true, value: 101 });
  assert.deepEqual(parseDigits('141'), { ok: true, value: 101 });
  assert.deepEqual(parseDigits('0000'), { ok: true, value: 0 }, '00:00 means 12:00');
  assert.deepEqual(parseDigits('1200'), { ok: true, value: 0 });
  assert.deepEqual(parseDigits('45'), { ok: true, value: 45 }, 'bare minutes mean 12:45');
});

test('parseDigits rejects impossible times without crashing', () => {
  assert.deepEqual(parseDigits('1360'), { ok: false, reason: 'minute' });
  assert.deepEqual(parseDigits('1300'), { ok: false, reason: 'hour' });
  assert.deepEqual(parseDigits(''), { ok: false, reason: 'empty' });
  assert.deepEqual(parseDigits('12345'), { ok: false, reason: 'empty' });
  assert.deepEqual(parseDigits('1a'), { ok: false, reason: 'empty' });
});

test('formatBuffer shows partial input in fixed slots', () => {
  assert.equal(formatBuffer(''), '--:--');
  assert.equal(formatBuffer('4'), '--:-4');
  assert.equal(formatBuffer('141'), '-1:41');
  assert.equal(formatBuffer('0141'), '01:41');
});

test('randomTimeAwayFrom never lands near the previous time', () => {
  for (let previous = 0; previous < 720; previous += 37) {
    for (let i = 0; i < 200; i += 1) {
      const next = randomTimeAwayFrom(previous, 30);
      assert.ok(
        circularDiff(next, previous) > 30,
        `got ${next} which is too close to ${previous}`,
      );
      assert.ok(next >= 0 && next < 720);
    }
  }
});
