import { ROUNDS_PER_PLAYER } from '../../core/config.js';
import { getDifficulty } from '../../core/difficulty.js';
import { ranked } from '../../state/players.js';
import { clear, el } from '../dom.js';

const OUTCOME_LABEL = {
  hearts: 'out of hearts',
  timeout: 'out of time',
  finished: `${ROUNDS_PER_PLAYER} rounds`,
};

function statLine(label, value) {
  return el('div', { class: 'stat' }, [
    el('span', { class: 'stat-value', text: String(value) }),
    el('span', { class: 'stat-label', text: label }),
  ]);
}

export function createScoreScreen({ game }) {
  const title = el('h2', { class: 'score-title' });
  const subtitle = el('p', { class: 'score-subtitle' });
  const board = el('div', { class: 'board' });
  const unlock = el('p', { class: 'unlock', hidden: true, text: 'Survival mode unlocked' });

  const again = el('button', {
    class: 'action action--primary',
    type: 'button',
    text: 'Play again',
    onpointerdown: (event) => {
      event.preventDefault();
      game.startGame();
    },
  });

  const home = el('button', {
    class: 'action',
    type: 'button',
    text: 'Start screen',
    onpointerdown: (event) => {
      event.preventDefault();
      game.toStart();
    },
  });

  const root = el('section', { class: 'screen screen--score' }, [
    title,
    subtitle,
    unlock,
    board,
    el('div', { class: 'actions' }, [again, home]),
  ]);

  function renderHardcore(state) {
    const player = state.players[0];
    title.textContent = 'Run over';
    subtitle.textContent = `best ${state.meta.bestHardcore}`;
    clear(board);
    board.appendChild(
      el('div', { class: 'player-card player-card--solo' }, [
        el('div', { class: 'player-score', text: String(player.score) }),
        el('div', { class: 'player-score-label', text: player.score === 1 ? 'round survived' : 'rounds survived' }),
      ]),
    );
  }

  function renderNormal(state) {
    const rows = ranked(state.players);
    const solo = rows.length === 1;
    title.textContent = solo ? 'Game over' : `Player ${rows[0].number} wins`;
    subtitle.textContent = `${getDifficulty(state.settings.difficulty).label}${
      state.newBest ? ' — new best' : ''
    }`;

    clear(board);
    for (const player of rows) {
      board.appendChild(
        el(
          'div',
          {
            class: `player-card${solo ? ' player-card--solo' : ''}`,
            style: { '--accent': player.color },
          },
          [
            solo
              ? null
              : el('div', { class: 'player-tag' }, [
                  el('span', { class: 'player-dot' }),
                  el('span', { text: `P${player.number}` }),
                ]),
            el('div', { class: 'player-score', text: player.score.toLocaleString() }),
            el('div', { class: 'player-stats' }, [
              statLine('perfect', `${player.perfectCount}/${player.roundsPlayed}`),
              statLine('streak', player.longestStreak),
              statLine('best round', player.bestRound.toLocaleString()),
            ]),
            el('div', { class: 'player-outcome', text: OUTCOME_LABEL[player.outcome] ?? '' }),
          ],
        ),
      );
    }
  }

  return {
    element: root,
    update(state) {
      unlock.hidden = !state.unlockedThisGame;
      if (state.settings.hardcore) renderHardcore(state);
      else renderNormal(state);
    },
  };
}
