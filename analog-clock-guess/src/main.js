import { formatTime } from './core/time.js';
import { createGame, PHASES } from './state/game.js';
import { el } from './ui/dom.js';
import { createPauseOverlay } from './ui/overlays/pause.js';
import { createGameScreen } from './ui/screens/game.js';
import { createScoreScreen } from './ui/screens/score.js';
import { createStartScreen } from './ui/screens/start.js';

const debug = new URLSearchParams(window.location.search).get('debug') === '1';

const screensHost = document.getElementById('screens');
const feedbackHost = document.getElementById('overlay-feedback');
const pauseHost = document.getElementById('overlay-pause');

const game = createGame({ debug });

const screens = {
  [PHASES.START]: createStartScreen({ game }),
  game: createGameScreen({ game, feedbackHost }),
  [PHASES.GAME_OVER]: createScoreScreen({ game }),
};

const pauseOverlay = createPauseOverlay({ game, host: pauseHost });

for (const screen of Object.values(screens)) screensHost.appendChild(screen.element);

const debugBadge = debug ? el('div', { class: 'debug-badge' }) : null;
if (debugBadge) document.body.appendChild(debugBadge);

/** The score screen doubles as game over; everything mid-game is the play screen. */
function screenFor(phase) {
  if (phase === PHASES.START) return screens[PHASES.START];
  if (phase === PHASES.GAME_OVER) return screens[PHASES.GAME_OVER];
  return screens.game;
}

let previousPhase = null;
let active = null;

function render(state) {
  // A brand new game must forget the last one's animation bookkeeping.
  if (state.phase === PHASES.SCRAMBLE && previousPhase !== PHASES.SCRAMBLE && state.round === 1) {
    if (previousPhase === PHASES.START || previousPhase === PHASES.GAME_OVER) screens.game.reset();
  }
  previousPhase = state.phase;

  const next = screenFor(state.phase);
  if (next !== active) {
    for (const screen of Object.values(screens)) screen.element.hidden = screen !== next;
    active = next;
  }
  document.body.dataset.phase = state.phase;

  next.update(state);
  pauseOverlay.update(state);
}

game.subscribe(render);
render(game.getState());

function frame(timestamp) {
  game.tick(timestamp);
  const state = game.getState();
  active?.tick?.(state);
  if (debugBadge) {
    debugBadge.textContent = state.target === null ? '' : `target ${formatTime(state.target)}`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.addEventListener('keydown', (event) => {
  const state = game.getState();
  if (state.phase === PHASES.INPUT) {
    if (screens.game.handleKey(event)) return;
  }
  if (event.key === 'Enter' || event.key === ' ') {
    if (state.phase === PHASES.START) {
      event.preventDefault();
      game.startGame();
    } else if (state.phase === PHASES.GAME_OVER) {
      event.preventDefault();
      game.startGame();
    } else if (state.paused) {
      event.preventDefault();
      game.resume();
    }
  }
  if (event.key === 'Escape' && !state.paused) game.pause();
});

// Leaving the app freezes the round instead of losing it.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) game.pause();
});
window.addEventListener('blur', () => game.pause());
