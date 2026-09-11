/**
 * `marks.hour`: 'all' | 'quarters' | 'none' — which hour ticks are drawn.
 * `marks.minute`: whether the 60 fine ticks are drawn.
 * `marks.numbers`: whether 1-12 are printed (only the idle start-screen clock does).
 * `marks.dots`: a dot where each numeral would sit — beginner's stand-in for the numbers.
 */
export const DIFFICULTIES = {
  beginner: {
    id: 'beginner',
    label: 'Beginner',
    scoreMultiplier: 1,
    marks: { hour: 'all', minute: true, numbers: false, dots: true },
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    scoreMultiplier: 1.25,
    marks: { hour: 'all', minute: false, numbers: false },
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    scoreMultiplier: 1.6,
    marks: { hour: 'quarters', minute: false, numbers: false },
  },
  expert: {
    id: 'expert',
    label: 'Expert',
    scoreMultiplier: 2,
    marks: { hour: 'none', minute: false, numbers: false },
  },
};

export const DIFFICULTY_ORDER = ['beginner', 'medium', 'hard', 'expert'];

/** The fully-marked face used by the idle clock on the start screen. */
export const SHOWCASE_MARKS = { hour: 'all', minute: true, numbers: true, dots: false };

export function getDifficulty(id) {
  return DIFFICULTIES[id] ?? DIFFICULTIES.beginner;
}
