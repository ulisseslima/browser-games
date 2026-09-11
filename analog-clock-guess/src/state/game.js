import {
  DEBUG_ANSWER_MS,
  DEBUG_SCRAMBLE_MS,
  MAX_PLAYERS,
  ROUNDS_PER_PLAYER,
  TIMING,
} from '../core/config.js';
import { DIFFICULTY_ORDER, getDifficulty } from '../core/difficulty.js';
import { grade } from '../core/grading.js';
import { roundScore } from '../core/scoring.js';
import { parseDigits, randomTimeAwayFrom } from '../core/time.js';
import { createRoster, nextActive } from './players.js';
import { load, save } from './persistence.js';

export const PHASES = {
  START: 'start',
  SCRAMBLE: 'scramble',
  INPUT: 'input',
  FEEDBACK: 'feedback',
  GAME_OVER: 'gameover',
};

/**
 * The single source of truth. Screens read `getState()` and never mutate it;
 * every transition happens in here so the phase timings stay authoritative even
 * when an animation stutters.
 */
export function createGame({ now = () => performance.now(), rng = Math.random, debug = false } = {}) {
  const stored = load();
  const listeners = new Set();

  const state = {
    phase: PHASES.START,
    paused: false,
    debug,
    settings: { ...stored.settings },
    meta: {
      hasPlayed: stored.hasPlayed,
      hardcoreUnlocked: stored.hardcoreUnlocked,
      bestScore: stored.bestScore,
      bestHardcore: stored.bestHardcore,
    },
    players: [],
    activeIndex: 0,
    target: null,
    previousTarget: null,
    buffer: '',
    invalidTick: 0,
    phaseStart: 0,
    phaseDuration: 0,
    round: 0,
    lastResult: null,
    unlockedThisGame: false,
    newBest: false,
  };

  let pausedAt = 0;

  const emit = () => listeners.forEach((fn) => fn(state));
  const timing = () => {
    const base = TIMING[state.settings.hardcore ? 'hardcore' : 'normal'];
    if (!debug) return base;
    return {
      ...base,
      answerMs: Math.min(base.answerMs, DEBUG_ANSWER_MS),
      scrambleMs: DEBUG_SCRAMBLE_MS,
    };
  };
  const scrambleMs = () => timing().scrambleMs;
  const activePlayer = () => state.players[state.activeIndex] ?? null;
  const infinite = () => state.settings.hardcore;

  function setPhase(phase, duration = 0) {
    state.phase = phase;
    state.phaseStart = now();
    state.phaseDuration = duration;
  }

  // --- start screen options ------------------------------------------------

  function persistSettings() {
    save({ settings: { ...state.settings } });
  }

  function cycleDifficulty() {
    const i = DIFFICULTY_ORDER.indexOf(state.settings.difficulty);
    state.settings.difficulty = DIFFICULTY_ORDER[(i + 1) % DIFFICULTY_ORDER.length];
    persistSettings();
    emit();
  }

  function setDifficulty(id) {
    if (!DIFFICULTY_ORDER.includes(id)) return;
    state.settings.difficulty = id;
    persistSettings();
    emit();
  }

  function cyclePlayerCount() {
    if (state.settings.hardcore) return; // survival is a solo run
    state.settings.playerCount = (state.settings.playerCount % MAX_PLAYERS) + 1;
    persistSettings();
    emit();
  }

  function toggleHardcore() {
    if (!state.meta.hardcoreUnlocked) return;
    state.settings.hardcore = !state.settings.hardcore;
    if (state.settings.hardcore) state.settings.playerCount = 1;
    persistSettings();
    emit();
  }

  // --- round lifecycle -----------------------------------------------------

  function startGame() {
    state.players = createRoster(state.settings.hardcore ? 1 : state.settings.playerCount);
    state.activeIndex = 0;
    state.previousTarget = null;
    state.lastResult = null;
    state.unlockedThisGame = false;
    state.newBest = false;
    state.round = 0;
    beginRound();
  }

  function beginRound() {
    state.target = randomTimeAwayFrom(state.previousTarget, 30, rng);
    state.previousTarget = state.target;
    state.buffer = '';
    state.round = activePlayer().roundsPlayed + 1;
    setPhase(PHASES.SCRAMBLE, scrambleMs());
    emit();
  }

  function enterInput() {
    setPhase(PHASES.INPUT, timing().answerMs);
    emit();
  }

  function finishRound(result, feedbackMs) {
    state.lastResult = result;
    setPhase(PHASES.FEEDBACK, feedbackMs);
    emit();
  }

  function submit() {
    if (state.phase !== PHASES.INPUT || state.paused) return;
    const parsed = parseDigits(state.buffer);
    if (!parsed.ok) {
      // Not an answer, just an impossible time: shake the display and let the clock run.
      state.buffer = '';
      state.invalidTick += 1;
      emit();
      return;
    }

    const elapsedMs = now() - state.phaseStart;
    const result = grade(parsed.value, state.target);
    const player = activePlayer();
    player.roundsPlayed += 1;

    if (infinite()) return resolveHardcore(player, result, parsed.value, elapsedMs);
    return resolveNormal(player, result, parsed.value, elapsedMs);
  }

  function resolveNormal(player, result, answer, elapsedMs) {
    const base = {
      playerIndex: player.index,
      answer,
      target: state.target,
      diff: result.diff,
      perfect: result.perfect,
      correct: result.correct,
      timeout: false,
    };

    if (result.correct) {
      player.correctStreak += 1;
      player.perfectStreak = result.perfect ? player.perfectStreak + 1 : 0;
      player.longestStreak = Math.max(player.longestStreak, player.correctStreak);
      if (result.perfect) player.perfectCount += 1;

      const score = roundScore({
        diff: result.diff,
        elapsedMs,
        windowMs: timing().answerMs,
        difficultyMultiplier: getDifficulty(state.settings.difficulty).scoreMultiplier,
        correctStreak: player.correctStreak,
        perfectStreak: player.perfectStreak,
      });
      player.score += score.points;
      player.bestRound = Math.max(player.bestRound, score.points);
      markFinished(player);
      finishRound({ ...base, ...score }, timing().correctFeedbackMs);
    } else {
      player.correctStreak = 0;
      player.perfectStreak = 0;
      player.hearts -= 1;
      if (player.hearts <= 0) player.outcome = 'hearts';
      markFinished(player);
      finishRound({ ...base, points: 0, heartsLeft: player.hearts }, timing().wrongFeedbackMs);
    }
  }

  function markFinished(player) {
    if (!player.outcome && player.roundsPlayed >= ROUNDS_PER_PLAYER) player.outcome = 'finished';
  }

  function resolveHardcore(player, result, answer, elapsedMs) {
    const base = {
      playerIndex: player.index,
      answer,
      target: state.target,
      diff: result.diff,
      perfect: result.perfect,
      correct: result.perfect, // survival only accepts a to-the-minute answer
      timeout: false,
    };

    if (!result.perfect) {
      player.hearts = 0;
      player.outcome = 'hearts';
      finishRound({ ...base, points: 0, heartsLeft: 0 }, timing().wrongFeedbackMs);
      return;
    }

    player.correctStreak += 1;
    player.perfectStreak += 1;
    player.perfectCount += 1;
    player.longestStreak = player.correctStreak;
    player.score = player.roundsPlayed;
    player.bestRound = player.score;
    finishRound({ ...base, points: 1, elapsedMs }, timing().correctFeedbackMs);
  }

  function timeOut() {
    const player = activePlayer();
    player.roundsPlayed += 1;
    player.correctStreak = 0;
    player.perfectStreak = 0;
    player.outcome = 'timeout';
    finishRound(
      {
        playerIndex: player.index,
        answer: null,
        target: state.target,
        diff: null,
        perfect: false,
        correct: false,
        timeout: true,
        points: 0,
        heartsLeft: player.hearts,
      },
      timing().wrongFeedbackMs,
    );
  }

  function advance() {
    // Always hand the clock to the next player still in it. Solo, that is the
    // same player again; in a group it makes every round a new turn.
    const next = nextActive(state.players, state.activeIndex, { infinite: infinite() });
    if (next === null) {
      endGame();
      return;
    }
    state.activeIndex = next;
    beginRound();
  }

  function endGame() {
    const patch = { hasPlayed: true };

    if (infinite()) {
      const survived = state.players[0].score;
      if (survived > state.meta.bestHardcore) {
        state.meta.bestHardcore = survived;
        state.newBest = true;
        patch.bestHardcore = survived;
      }
    } else {
      const best = Math.max(...state.players.map((p) => p.score));
      if (best > state.meta.bestScore) {
        state.meta.bestScore = best;
        state.newBest = true;
        patch.bestScore = best;
      }
      // Five flawless rounds in one game opens survival mode.
      const perfectGame = state.players.some(
        (p) => p.perfectCount >= ROUNDS_PER_PLAYER && p.outcome === 'finished',
      );
      if (perfectGame && !state.meta.hardcoreUnlocked) {
        state.meta.hardcoreUnlocked = true;
        state.unlockedThisGame = true;
        patch.hardcoreUnlocked = true;
      }
    }

    state.meta.hasPlayed = true;
    save(patch);
    setPhase(PHASES.GAME_OVER);
    emit();
  }

  function toStart() {
    state.settings.hardcore = state.settings.hardcore && state.meta.hardcoreUnlocked;
    setPhase(PHASES.START);
    emit();
  }

  // --- input ---------------------------------------------------------------

  function pressDigit(digit) {
    if (state.phase !== PHASES.INPUT || state.paused || state.buffer.length >= 4) return;
    state.buffer += String(digit);
    emit();
    // A full four digits is an answer in itself — no confirmation needed.
    if (state.buffer.length === 4) submit();
  }

  function pressBackspace() {
    if (state.phase !== PHASES.INPUT || state.paused || !state.buffer) return;
    state.buffer = state.buffer.slice(0, -1);
    emit();
  }

  // --- clock ---------------------------------------------------------------

  function tick(timestamp = now()) {
    if (state.paused) return;
    const elapsed = timestamp - state.phaseStart;
    if (state.phase === PHASES.SCRAMBLE && elapsed >= state.phaseDuration) enterInput();
    else if (state.phase === PHASES.INPUT && elapsed >= state.phaseDuration) timeOut();
    else if (state.phase === PHASES.FEEDBACK && elapsed >= state.phaseDuration) advance();
  }

  /** 0..1 through the current phase. */
  function phaseProgress(timestamp = now()) {
    if (!state.phaseDuration) return 0;
    const elapsed = state.paused ? pausedAt - state.phaseStart : timestamp - state.phaseStart;
    return Math.min(1, Math.max(0, elapsed / state.phaseDuration));
  }

  function pause() {
    if (state.paused || state.phase === PHASES.START || state.phase === PHASES.GAME_OVER) return;
    state.paused = true;
    pausedAt = now();
    emit();
  }

  function resume() {
    if (!state.paused) return;
    // Give back exactly the time spent away, so backgrounding is never a loss.
    state.phaseStart += now() - pausedAt;
    state.paused = false;
    emit();
  }

  return {
    getState: () => state,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    activePlayer,
    phaseProgress,
    setDifficulty,
    cycleDifficulty,
    cyclePlayerCount,
    toggleHardcore,
    startGame,
    pressDigit,
    pressBackspace,
    submit,
    tick,
    pause,
    resume,
    toStart,
  };
}
