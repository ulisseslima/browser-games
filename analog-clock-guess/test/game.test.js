import test from 'node:test';
import assert from 'node:assert/strict';

import { createGame, PHASES } from '../src/state/game.js';
import { reset } from '../src/state/persistence.js';
import { TIMING } from '../src/core/config.js';
import { normalizeTime, toHourMinute } from '../src/core/time.js';

/** Drives a game with a clock we control, so no test ever waits on real time. */
function harness({ difficulty = 'beginner', playerCount = 1, hardcore = false } = {}) {
  reset();
  let clock = 0;
  const game = createGame({ now: () => clock, rng: Math.random });
  game.setDifficulty(difficulty);
  for (let i = 1; i < playerCount; i += 1) game.cyclePlayerCount();
  if (hardcore) {
    game.getState().meta.hardcoreUnlocked = true;
    game.toggleHardcore();
  }

  const timing = TIMING[hardcore ? 'normal' : 'normal'];

  const api = {
    game,
    state: () => game.getState(),
    advance(ms) {
      clock += ms;
      game.tick(clock);
    },
    /** Skip the scramble so the round is accepting input. */
    toInput() {
      api.advance(game.getState().phaseDuration + 1);
      assert.equal(game.getState().phase, PHASES.INPUT);
      return api;
    },
    /** Skip the feedback overlay so the next round (or game over) starts. */
    pastFeedback() {
      api.advance(game.getState().phaseDuration + 1);
      return api;
    },
    type(digits) {
      for (const d of String(digits)) game.pressDigit(d);
      return api;
    },
    /** Type the exact time currently on the clock. */
    answerOffsetBy(offset) {
      const { hour, minute } = toHourMinute(normalizeTime(game.getState().target + offset));
      api.type(`${String(hour).padStart(2, '0')}${String(minute).padStart(2, '0')}`);
      return api;
    },
    playRound(offset, { spend = 0 } = {}) {
      api.toInput();
      if (spend) api.advance(spend);
      api.answerOffsetBy(offset);
      api.pastFeedback();
      return api;
    },
    timeoutRound() {
      api.toInput();
      api.advance(timing.answerMs + 1);
      api.pastFeedback();
      return api;
    },
  };
  return api;
}

test('a clean solo game runs five rounds and ends with a score', () => {
  const h = harness();
  h.game.startGame();
  assert.equal(h.state().phase, PHASES.SCRAMBLE);

  for (let i = 0; i < 5; i += 1) h.playRound(0);

  assert.equal(h.state().phase, PHASES.GAME_OVER);
  const player = h.state().players[0];
  assert.equal(player.roundsPlayed, 5);
  assert.equal(player.perfectCount, 5);
  assert.equal(player.outcome, 'finished');
  assert.ok(player.score > 0);
  assert.equal(h.state().meta.hasPlayed, true);
});

test('five perfect rounds unlock hardcore survival', () => {
  const h = harness();
  h.game.startGame();
  for (let i = 0; i < 5; i += 1) h.playRound(0);
  assert.equal(h.state().unlockedThisGame, true);
  assert.equal(h.state().meta.hardcoreUnlocked, true);
});

test('an imperfect but in-tolerance game does not unlock hardcore', () => {
  const h = harness();
  h.game.startGame();
  for (let i = 0; i < 5; i += 1) h.playRound(3);
  assert.equal(h.state().players[0].perfectCount, 0);
  assert.equal(h.state().meta.hardcoreUnlocked, false);
  assert.ok(h.state().players[0].score > 0, 'within five minutes still scores');
});

test('three wrong answers end the game before the fifth round', () => {
  const h = harness();
  h.game.startGame();
  for (let i = 0; i < 3; i += 1) h.playRound(30);

  assert.equal(h.state().phase, PHASES.GAME_OVER);
  const player = h.state().players[0];
  assert.equal(player.hearts, 0);
  assert.equal(player.outcome, 'hearts');
  assert.equal(player.roundsPlayed, 3);
  assert.equal(player.score, 0);
});

test('running out of time ends that game immediately', () => {
  const h = harness();
  h.game.startGame();
  h.playRound(0);
  h.timeoutRound();

  assert.equal(h.state().phase, PHASES.GAME_OVER);
  assert.equal(h.state().players[0].outcome, 'timeout');
  assert.equal(h.state().players[0].hearts, 3, 'a timeout costs the game, not a heart');
});

test('an impossible time is rejected without costing a heart or a round', () => {
  const h = harness();
  h.game.startGame();
  h.toInput();
  h.type('1399'); // 13:99

  assert.equal(h.state().phase, PHASES.INPUT, 'still the same round');
  assert.equal(h.state().buffer, '');
  assert.equal(h.state().invalidTick, 1);
  assert.equal(h.state().players[0].hearts, 3);
  assert.equal(h.state().players[0].roundsPlayed, 0);
});

test('three digits plus check reads the same as four digits', () => {
  const h = harness();
  h.game.startGame();
  h.toInput();
  const { hour, minute } = toHourMinute(h.state().target);
  if (hour >= 10) return; // needs a single-digit hour to be a three-digit entry
  h.type(`${hour}${String(minute).padStart(2, '0')}`);
  assert.equal(h.state().phase, PHASES.INPUT, 'three digits do not auto-submit');
  h.game.submit();
  assert.equal(h.state().phase, PHASES.FEEDBACK);
  assert.equal(h.state().lastResult.perfect, true);
});

test('turns rotate between players and skip the eliminated', () => {
  const h = harness({ playerCount: 3 });
  h.game.startGame();
  assert.equal(h.state().players.length, 3);

  // Player 1 burns all three hearts on their first three turns.
  for (let round = 0; round < 3; round += 1) {
    assert.equal(h.state().activeIndex, 0);
    h.playRound(30);
    if (h.state().phase === PHASES.GAME_OVER) break;
    assert.equal(h.state().activeIndex, 1);
    h.playRound(0);
    assert.equal(h.state().activeIndex, 2);
    h.playRound(0);
  }

  assert.equal(h.state().players[0].outcome, 'hearts');
  // Player 1 is out, so the rotation is now only players 2 and 3.
  assert.notEqual(h.state().activeIndex, 0);

  while (h.state().phase !== PHASES.GAME_OVER) h.playRound(0);

  assert.equal(h.state().players[1].roundsPlayed, 5);
  assert.equal(h.state().players[2].roundsPlayed, 5);
  assert.equal(h.state().players[0].roundsPlayed, 3);
});

test('answering faster scores more', () => {
  const fast = harness();
  fast.game.startGame();
  fast.playRound(0);

  const slow = harness();
  slow.game.startGame();
  slow.playRound(0, { spend: 40_000 });

  assert.ok(fast.state().players[0].score > slow.state().players[0].score);
});

test('pausing gives back the time spent away', () => {
  const h = harness();
  h.game.startGame();
  h.toInput();
  const deadline = h.state().phaseStart + h.state().phaseDuration;

  h.game.pause();
  h.advance(10_000);
  assert.equal(h.state().phase, PHASES.INPUT, 'the clock does not run while paused');
  h.game.resume();

  assert.equal(h.state().phaseStart + h.state().phaseDuration, deadline + 10_000);
});

test('survival ends on the first answer that is not exact', () => {
  const h = harness({ hardcore: true });
  h.game.startGame();
  h.playRound(0);
  assert.equal(h.state().phase, PHASES.SCRAMBLE, 'an exact answer keeps the run alive');
  h.playRound(0);
  assert.equal(h.state().players[0].score, 2);

  h.playRound(2); // inside the normal tolerance, but not exact
  assert.equal(h.state().phase, PHASES.GAME_OVER);
  assert.equal(h.state().players[0].score, 2, 'the fatal round does not count');
  assert.equal(h.state().meta.bestHardcore, 2);
});
