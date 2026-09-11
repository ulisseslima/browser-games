import { clear, el } from '../dom.js';

/**
 * Backgrounding the tab or hitting the Android home button must not cost a round,
 * so the timer freezes behind this until the player taps to come back.
 */
export function createPauseOverlay({ game, host }) {
  return {
    update(state) {
      const show = state.paused;
      if (show === !host.hidden) return;
      clear(host);
      host.hidden = !show;
      if (!show) return;
      host.appendChild(
        el('button', {
          class: 'resume',
          type: 'button',
          text: 'Paused — tap to resume',
          onpointerdown: (event) => {
            event.preventDefault();
            game.resume();
          },
        }),
      );
    },
  };
}
