import { TOLERANCE_MINUTES } from './config.js';
import { circularDiff } from './time.js';

/**
 * @returns {{diff: number, perfect: boolean, correct: boolean}}
 */
export function grade(answer, target) {
  const diff = circularDiff(answer, target);
  return {
    diff,
    perfect: diff === 0,
    correct: diff <= TOLERANCE_MINUTES,
  };
}
