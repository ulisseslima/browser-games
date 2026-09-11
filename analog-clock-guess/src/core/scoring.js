import { SCORING } from './config.js';

export function accuracyPoints(diff) {
  const value = SCORING.accuracyMax * (1 - diff / SCORING.accuracyFalloff);
  return Math.max(0, Math.round(value));
}

export function speedPoints(elapsedMs, windowMs) {
  const remaining = Math.max(0, 1 - elapsedMs / windowMs);
  return Math.round(SCORING.speedMax * remaining);
}

function cappedMultiplier(streak, step, cap) {
  if (streak <= 1) return 1;
  return Math.min(cap, 1 + step * (streak - 1));
}

/** @param streak number of consecutive correct answers, including this one. */
export function streakMultiplier(streak) {
  return cappedMultiplier(streak, SCORING.streakStep, SCORING.streakCap);
}

/** @param streak number of consecutive to-the-minute answers, including this one. */
export function perfectMultiplier(streak) {
  return cappedMultiplier(streak, SCORING.perfectStep, SCORING.perfectCap);
}

/**
 * Score for one answered round. Streak counts are the values *after* this answer.
 * @returns {{points: number, accuracy: number, speed: number, multiplier: number}}
 */
export function roundScore({
  diff,
  elapsedMs,
  windowMs,
  difficultyMultiplier = 1,
  correctStreak = 1,
  perfectStreak = 0,
}) {
  const accuracy = accuracyPoints(diff);
  const speed = speedPoints(elapsedMs, windowMs);
  const multiplier =
    difficultyMultiplier * streakMultiplier(correctStreak) * perfectMultiplier(perfectStreak);
  return {
    accuracy,
    speed,
    multiplier,
    points: Math.round((accuracy + speed) * multiplier),
  };
}
