import test from 'node:test';
import assert from 'node:assert/strict';

import { grade } from '../src/core/grading.js';

test('the tolerance window is five minutes inclusive', () => {
  assert.deepEqual(grade(100, 105), { diff: 5, perfect: false, correct: true });
  assert.deepEqual(grade(100, 106), { diff: 6, perfect: false, correct: false });
  assert.deepEqual(grade(100, 95), { diff: 5, perfect: false, correct: true });
});

test('an exact answer is perfect', () => {
  assert.deepEqual(grade(101, 101), { diff: 0, perfect: true, correct: true });
});

test('tolerance wraps across 12 o\'clock', () => {
  // Answering 12:02 when the clock reads 11:58.
  assert.equal(grade(2, 718).correct, true);
  assert.equal(grade(2, 718).diff, 4);
});
