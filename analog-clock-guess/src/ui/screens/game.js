import { HEARTS_PER_PLAYER, ROUNDS_PER_PLAYER } from '../../core/config.js';
import { getDifficulty } from '../../core/difficulty.js';
import { formatBuffer, formatTime } from '../../core/time.js';
import { PHASES } from '../../state/game.js';
import { createClock } from '../clock.js';
import { clear, el } from '../dom.js';
import { heartsRow, playHeartBreak } from '../overlays/heart-break.js';
import { createNumpad } from '../numpad.js';

/** Below this much of the answer window left, the seconds hand turns urgent. */
const URGENT_AT = 0.25;

export function createGameScreen({ game, feedbackHost }) {
  const clock = createClock({ marks: getDifficulty('beginner').marks });

  const turnBadge = el('div', { class: 'turn-badge' });
  const pips = el('div', { class: 'pips' });
  const hearts = el('div', { class: 'hearts-slot' });
  const topbar = el('header', { class: 'topbar' }, [turnBadge, pips, hearts]);

  const readout = el('div', { class: 'readout', 'aria-live': 'polite' });
  const floater = el('div', { class: 'floater', hidden: true });

  const numpad = createNumpad({
    onDigit: (d) => game.pressDigit(d),
    onBackspace: () => game.pressBackspace(),
    onSubmit: () => game.submit(),
  });

  const banner = el('div', { class: 'turn-banner', hidden: true });

  const root = el('section', { class: 'screen screen--game' }, [
    topbar,
    el('div', { class: 'clock-stage' }, [clock.element, banner]),
    el('div', { class: 'readout-slot' }, [readout, floater]),
    numpad.element,
  ]);

  let lastPhase = null;
  let lastInvalid = 0;
  let lastResult = null;
  let scrambling = false;

  function renderPips(state, player) {
    clear(pips);
    if (state.settings.hardcore) {
      pips.appendChild(el('span', { class: 'round-count', text: `round ${player.roundsPlayed + 1}` }));
      return;
    }
    for (let i = 0; i < ROUNDS_PER_PLAYER; i += 1) {
      const done = i < player.roundsPlayed;
      const current = i === player.roundsPlayed;
      pips.appendChild(
        el('span', { class: `pip${done ? ' pip--done' : ''}${current ? ' pip--now' : ''}` }),
      );
    }
  }

  function showFloater(text, tone) {
    floater.textContent = text;
    floater.className = `floater floater--${tone}`;
    floater.hidden = false;
    floater.animate(
      [
        { transform: 'translateY(6px)', opacity: 0 },
        { transform: 'translateY(-10px)', opacity: 1, offset: 0.3 },
        { transform: 'translateY(-22px)', opacity: 0 },
      ],
      { duration: 900, easing: 'ease-out' },
    ).finished.catch(() => {}).then(() => {
      floater.hidden = true;
    });
  }

  function shakeReadout() {
    readout.animate(
      [
        { transform: 'translateX(0)' },
        { transform: 'translateX(-8px)' },
        { transform: 'translateX(7px)' },
        { transform: 'translateX(-4px)' },
        { transform: 'translateX(0)' },
      ],
      { duration: 260, easing: 'ease-in-out' },
    );
  }

  function onFeedback(state) {
    const result = state.lastResult;
    if (!result) return;

    if (result.correct) {
      const label = state.settings.hardcore
        ? 'exact'
        : `+${result.points}${result.perfect ? ' perfect' : ''}`;
      showFloater(label, result.perfect ? 'perfect' : 'good');
      return;
    }

    const message = result.timeout ? 'Out of time' : 'Wrong';
    const detail = state.settings.hardcore
      ? `it was ${formatTime(result.target)}`
      : result.timeout
        ? `it was ${formatTime(result.target)}`
        : `off by ${result.diff} min — it was ${formatTime(result.target)}`;

    playHeartBreak(feedbackHost, {
      heartsLeft: state.settings.hardcore ? 0 : result.heartsLeft ?? 0,
      durationMs: state.phaseDuration,
      message,
      detail,
    });
  }

  return {
    element: root,

    update(state) {
      const player = state.players[state.activeIndex];
      if (!player) return;

      const difficulty = getDifficulty(state.settings.difficulty);
      clock.setMarks(difficulty.marks);
      clock.setAccent(player.color);
      root.style.setProperty('--accent', player.color);

      const multiplayer = state.players.length > 1;
      turnBadge.hidden = !multiplayer;
      turnBadge.textContent = `P${player.number}`;

      renderPips(state, player);

      clear(hearts);
      if (!state.settings.hardcore) hearts.appendChild(heartsRow(player.hearts, HEARTS_PER_PLAYER));

      readout.textContent = formatBuffer(state.buffer);
      readout.classList.toggle('readout--empty', state.buffer.length === 0);
      numpad.setEnabled(state.phase === PHASES.INPUT && !state.paused);

      if (state.invalidTick !== lastInvalid) {
        lastInvalid = state.invalidTick;
        shakeReadout();
      }

      if (state.phase !== lastPhase || state.lastResult !== lastResult) {
        const enteringScramble = state.phase === PHASES.SCRAMBLE && lastPhase !== PHASES.SCRAMBLE;
        if (enteringScramble) {
          banner.hidden = !multiplayer;
          banner.textContent = `Player ${player.number}`;
          scrambling = true;
          clock.scramble(state.target, state.phaseDuration).then(() => {
            scrambling = false;
          });
        }
        if (state.phase === PHASES.INPUT) banner.hidden = true;
        if (state.phase === PHASES.FEEDBACK && state.lastResult !== lastResult) onFeedback(state);
        lastPhase = state.phase;
        lastResult = state.lastResult;
      }
    },

    /** Per-frame: the seconds hand is the countdown. */
    tick(state) {
      if (scrambling) return;
      if (state.phase === PHASES.INPUT) {
        const progress = game.phaseProgress();
        clock.setSecondProgress(progress);
        clock.element.classList.toggle('clock--urgent', progress > 1 - URGENT_AT);
      } else if (state.phase !== PHASES.SCRAMBLE) {
        clock.element.classList.remove('clock--urgent');
      }
    },

    handleKey(event) {
      return numpad.handleKey(event);
    },

    /** Re-arm transition tracking when a fresh game starts. */
    reset() {
      lastPhase = null;
      lastResult = null;
      scrambling = false;
      banner.hidden = true;
    },
  };
}
