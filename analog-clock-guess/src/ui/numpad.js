import { el } from './dom.js';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'back', '0', 'check'];
const LABELS = { back: '⌫', check: '✅' };

/**
 * The only input surface in the game. Uses pointerdown so a tap registers on the
 * press rather than after the browser's click resolution.
 */
export function createNumpad({ onDigit, onBackspace, onSubmit }) {
  const buttons = new Map();

  const press = (key) => {
    if (key === 'back') onBackspace();
    else if (key === 'check') onSubmit();
    else onDigit(key);
  };

  const root = el('div', { class: 'numpad', role: 'group', 'aria-label': 'Time entry' });

  for (const key of KEYS) {
    const button = el('button', {
      class: `key key--${key}`,
      type: 'button',
      'data-key': key,
      'aria-label': key === 'back' ? 'Delete' : key === 'check' ? 'Submit' : key,
      text: LABELS[key] ?? key,
      onpointerdown: (event) => {
        event.preventDefault();
        button.classList.remove('key--hit');
        // Restart the flash even on a rapid repeat press.
        void button.offsetWidth;
        button.classList.add('key--hit');
        press(key);
      },
      onpointerup: (event) => event.preventDefault(),
      onanimationend: () => button.classList.remove('key--hit'),
    });
    buttons.set(key, button);
    root.appendChild(button);
  }

  return {
    element: root,
    /** Mirrors a physical keyboard onto the pad so desktop play feels the same. */
    handleKey(event) {
      const map = { Backspace: 'back', Enter: 'check', ' ': 'check' };
      const key = /^[0-9]$/.test(event.key) ? event.key : map[event.key];
      if (!key) return false;
      event.preventDefault();
      buttons.get(key)?.dispatchEvent(new PointerEvent('pointerdown', { cancelable: true }));
      return true;
    },
    setEnabled(enabled) {
      root.classList.toggle('numpad--disabled', !enabled);
      for (const button of buttons.values()) button.disabled = !enabled;
    },
  };
}
