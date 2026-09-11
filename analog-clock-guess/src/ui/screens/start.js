import { MAX_PLAYERS } from '../../core/config.js';
import { DIFFICULTIES, DIFFICULTY_ORDER, SHOWCASE_MARKS } from '../../core/difficulty.js';
import { timeFromDate } from '../../core/time.js';
import { createClock } from '../clock.js';
import { el } from '../dom.js';

/**
 * A live clock you tap to play. The options only appear once a game has been
 * finished, so a first-time player has exactly one thing they can do.
 */
export function createStartScreen({ game }) {
  const clock = createClock({ marks: SHOWCASE_MARKS, interactive: true });
  clock.element.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    game.startGame();
  });

  const tapButton = el('button', {
    class: 'start-tap',
    type: 'button',
    text: 'Tap the clock',
    onpointerdown: (event) => {
      event.preventDefault();
      game.startGame();
    },
  });

  const difficultyChips = new Map();
  const difficultyRow = el('div', { class: 'chips', role: 'group', 'aria-label': 'Difficulty' });
  for (const id of DIFFICULTY_ORDER) {
    const chip = el('button', {
      class: 'chip',
      type: 'button',
      text: DIFFICULTIES[id].label,
      onpointerdown: (event) => {
        event.preventDefault();
        game.setDifficulty(id);
      },
    });
    difficultyChips.set(id, chip);
    difficultyRow.appendChild(chip);
  }

  const playersChip = el('button', {
    class: 'chip chip--players',
    type: 'button',
    onpointerdown: (event) => {
      event.preventDefault();
      game.cyclePlayerCount();
    },
  });

  const hardcoreChip = el('button', {
    class: 'chip chip--hardcore',
    type: 'button',
    text: 'Survival',
    onpointerdown: (event) => {
      event.preventDefault();
      game.toggleHardcore();
    },
  });

  const best = el('p', { class: 'best' });
  const options = el('div', { class: 'options' }, [
    difficultyRow,
    el('div', { class: 'chips' }, [playersChip, hardcoreChip]),
  ]);

  const root = el('section', { class: 'screen screen--start' }, [
    el('h1', { class: 'wordmark', text: 'clock guess' }),
    el('div', { class: 'clock-stage' }, [clock.element]),
    tapButton,
    options,
    best,
  ]);

  return {
    element: root,

    update(state) {
      const { settings, meta } = state;
      options.hidden = !meta.hasPlayed;

      for (const [id, chip] of difficultyChips) {
        chip.classList.toggle('chip--on', settings.difficulty === id);
        chip.setAttribute('aria-pressed', String(settings.difficulty === id));
      }

      playersChip.textContent =
        settings.playerCount === 1 ? '1 player' : `${settings.playerCount} players`;
      playersChip.disabled = settings.hardcore;
      playersChip.title = `Tap to add a player (up to ${MAX_PLAYERS})`;

      hardcoreChip.hidden = !meta.hardcoreUnlocked;
      hardcoreChip.classList.toggle('chip--on', settings.hardcore);
      hardcoreChip.setAttribute('aria-pressed', String(settings.hardcore));

      const bestValue = settings.hardcore
        ? meta.bestHardcore && `best run ${meta.bestHardcore}`
        : meta.bestScore && `best ${meta.bestScore.toLocaleString()}`;
      best.textContent = bestValue || '';
      best.hidden = !bestValue;
    },

    /** The idle clock shows the real time, seconds sweeping smoothly. */
    tick() {
      const minutes = timeFromDate();
      clock.setTime(minutes);
      clock.setSecondProgress(minutes % 1);
    },
  };
}
