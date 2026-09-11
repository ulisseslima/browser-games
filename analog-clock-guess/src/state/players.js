import { HEARTS_PER_PLAYER, PLAYER_COLORS, ROUNDS_PER_PLAYER } from '../core/config.js';

export function createPlayer(index) {
  return {
    index,
    number: index + 1,
    color: PLAYER_COLORS[index % PLAYER_COLORS.length],
    score: 0,
    hearts: HEARTS_PER_PLAYER,
    roundsPlayed: 0,
    correctStreak: 0,
    perfectStreak: 0,
    longestStreak: 0,
    perfectCount: 0,
    bestRound: 0,
    /** null while still playing, otherwise 'hearts' | 'timeout' | 'finished'. */
    outcome: null,
  };
}

export function createRoster(count) {
  return Array.from({ length: count }, (_, i) => createPlayer(i));
}

export function isDone(player, { infinite = false } = {}) {
  if (player.outcome) return true;
  return !infinite && player.roundsPlayed >= ROUNDS_PER_PLAYER;
}

/** Next player still in the game, searching forward from `from`. Null when nobody is left. */
export function nextActive(players, from, options) {
  for (let step = 1; step <= players.length; step += 1) {
    const candidate = players[(from + step) % players.length];
    if (!isDone(candidate, options)) return candidate.index;
  }
  return null;
}

/** Highest score first; ties broken by perfect answers, then by player order. */
export function ranked(players) {
  return [...players].sort(
    (a, b) => b.score - a.score || b.perfectCount - a.perfectCount || a.index - b.index,
  );
}
