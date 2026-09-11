import test from 'node:test';
import assert from 'node:assert/strict';

import {
  accuracyPoints,
  perfectMultiplier,
  roundScore,
  speedPoints,
  streakMultiplier,
} from '../src/core/scoring.js';

test('accuracy peaks at an exact answer and decays to the tolerance edge', () => {
  assert.equal(accuracyPoints(0), 1000);
  assert.equal(accuracyPoints(5), 167);
  assert.equal(accuracyPoints(6), 0);
  assert.equal(accuracyPoints(600), 0, 'never goes negative');
});

test('speed rewards answering early and floors at the buzzer', () => {
  assert.equal(speedPoints(0, 60_000), 500);
  assert.equal(speedPoints(30_000, 60_000), 250);
  assert.equal(speedPoints(60_000, 60_000), 0);
  assert.equal(speedPoints(90_000, 60_000), 0, 'overtime does not go negative');
});

test('multipliers start at 1 and respect their caps', () => {
  assert.equal(streakMultiplier(0), 1);
  assert.equal(streakMultiplier(1), 1);
  assert.equal(streakMultiplier(2), 1.1);
  assert.equal(streakMultiplier(99), 1.5);

  assert.equal(perfectMultiplier(0), 1);
  assert.equal(perfectMultiplier(1), 1);
  assert.equal(perfectMultiplier(3), 1.5);
  assert.equal(perfectMultiplier(99), 2);
});

test('roundScore combines accuracy, speed and every multiplier', () => {
  const result = roundScore({
    diff: 0,
    elapsedMs: 0,
    windowMs: 60_000,
    difficultyMultiplier: 2,
    correctStreak: 1,
    perfectStreak: 1,
  });
  assert.equal(result.accuracy, 1000);
  assert.equal(result.speed, 500);
  assert.equal(result.points, 3000);

  const streaking = roundScore({
    diff: 0,
    elapsedMs: 30_000,
    windowMs: 60_000,
    difficultyMultiplier: 1,
    correctStreak: 2,
    perfectStreak: 2,
  });
  // (1000 + 250) * 1 * 1.1 * 1.25
  assert.equal(streaking.points, 1719);
});
