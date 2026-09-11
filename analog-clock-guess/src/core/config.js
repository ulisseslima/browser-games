// Every tunable lives here so balancing never means hunting through game code.

/** Minutes on a 12-hour dial. A time is a single integer in [0, 719], 0 = 12:00. */
export const DIAL_MINUTES = 720;

/** An answer this many minutes off (or less) still counts as correct. */
export const TOLERANCE_MINUTES = 5;

export const ROUNDS_PER_PLAYER = 5;
export const HEARTS_PER_PLAYER = 3;
export const MAX_PLAYERS = 9;

export const TIMING = {
  normal: {
    answerMs: 60_000,
    scrambleMs: 3_000,
    correctFeedbackMs: 700,
    wrongFeedbackMs: 1_400,
  },
  hardcore: {
    answerMs: 5_000,
    scrambleMs: 2_000,
    correctFeedbackMs: 400,
    wrongFeedbackMs: 1_400,
  },
};

export const SCORING = {
  accuracyMax: 1000,
  // Points fall off linearly and hit zero one minute past the tolerance window.
  accuracyFalloff: TOLERANCE_MINUTES + 1,
  speedMax: 500,
  streakStep: 0.1,
  streakCap: 1.5,
  perfectStep: 0.25,
  perfectCap: 2,
};

/**
 * Turn colors, assigned by player index. Picked to stay separable under the common
 * color-vision deficiencies; the player number is always shown next to the color.
 */
export const PLAYER_COLORS = [
  '#4cc9f0',
  '#f7b267',
  '#8ce99a',
  '#e879f9',
  '#ffd166',
  '#7aa2f7',
  '#ff8fa3',
  '#a5d8ff',
  '#c0eb75',
];

/** `?debug=1` reveals the target time and shortens every wait so QA is quick. */
export const DEBUG_SCRAMBLE_MS = 400;
export const DEBUG_ANSWER_MS = 6_000;
