const KEY = 'analog-clock-guess/v1';

const DEFAULTS = {
  hasPlayed: false,
  hardcoreUnlocked: false,
  bestScore: 0,
  bestHardcore: 0,
  settings: { difficulty: 'beginner', playerCount: 1, hardcore: false },
};

// Private-mode browsers throw on localStorage access, so every call degrades to memory.
let cache = null;

export function load() {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(KEY);
    cache = raw ? { ...DEFAULTS, ...JSON.parse(raw) } : { ...DEFAULTS };
  } catch {
    cache = { ...DEFAULTS };
  }
  return cache;
}

/** Test seam: drop the in-memory copy so each scenario starts clean. */
export function reset() {
  cache = null;
}

export function save(patch) {
  cache = { ...load(), ...patch };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    /* keep the in-memory copy and carry on */
  }
  return cache;
}
