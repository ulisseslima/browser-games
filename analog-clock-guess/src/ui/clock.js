import { hourHandAngle, minuteHandAngle, secondHandAngle } from '../core/time.js';
import { prefersReducedMotion, svg } from './dom.js';

const CENTER = 100;
const TAU = Math.PI * 2;

/** Point on the dial at `index/steps` of a full turn, `radius` from the center. */
function dialPoint(index, steps, radius) {
  const angle = (index / steps) * TAU - Math.PI / 2;
  return { x: CENTER + Math.cos(angle) * radius, y: CENTER + Math.sin(angle) * radius };
}

function tick(index, steps, inner, outer, className) {
  const a = dialPoint(index, steps, inner);
  const b = dialPoint(index, steps, outer);
  return svg('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: className });
}

function hand(className, tail, length, width) {
  const group = svg('g', { class: `hand ${className}` }, [
    svg('line', {
      x1: CENTER,
      y1: CENTER + tail,
      x2: CENTER,
      y2: CENTER - length,
      'stroke-width': width,
      'stroke-linecap': 'round',
    }),
  ]);
  return group;
}

/**
 * The clock face. Hour and minute hands hold the puzzle time; the seconds hand is
 * driven separately because during a round it doubles as the countdown.
 */
export function createClock({ marks, interactive = false } = {}) {
  const minuteTicks = svg('g', { class: 'marks marks--minute' });
  for (let i = 0; i < 60; i += 1) {
    if (i % 5 === 0) continue;
    minuteTicks.appendChild(tick(i, 60, 84, 90, 'tick tick--minute'));
  }

  const hourTicks = svg('g', { class: 'marks marks--hour' });
  for (let i = 0; i < 12; i += 1) {
    const node = tick(i, 12, 77, 90, `tick tick--hour${i % 3 === 0 ? ' tick--quarter' : ''}`);
    hourTicks.appendChild(node);
  }

  const dots = svg('g', { class: 'marks marks--dots' });
  for (let i = 0; i < 12; i += 1) {
    const p = dialPoint(i, 12, 64);
    dots.appendChild(svg('circle', { class: 'dial-dot', cx: p.x, cy: p.y, r: 2.6 }));
  }

  const numbers = svg('g', { class: 'marks marks--numbers' });
  for (let i = 0; i < 12; i += 1) {
    const p = dialPoint(i, 12, 64);
    numbers.appendChild(
      svg('text', {
        x: p.x,
        y: p.y,
        class: 'dial-number',
        'text-anchor': 'middle',
        'dominant-baseline': 'central',
        text: String(i === 0 ? 12 : i),
      }),
    );
  }

  const hourHand = hand('hand--hour', 14, 48, 7);
  const minuteHand = hand('hand--minute', 16, 72, 5);
  const secondHand = hand('hand--second', 22, 80, 2);

  const root = svg(
    'svg',
    {
      class: `clock${interactive ? ' clock--interactive' : ''}`,
      viewBox: '0 0 200 200',
      role: 'img',
      'aria-label': 'Analog clock',
    },
    [
      svg('circle', { class: 'clock-face', cx: CENTER, cy: CENTER, r: 96 }),
      minuteTicks,
      hourTicks,
      dots,
      numbers,
      hourHand,
      minuteHand,
      secondHand,
      svg('circle', { class: 'clock-pivot', cx: CENTER, cy: CENTER, r: 4.5 }),
    ],
  );

  const angles = { hour: 0, minute: 0, second: 0 };

  function paint(name, node, degrees) {
    angles[name] = degrees;
    node.style.transform = `rotate(${degrees}deg)`;
  }

  function setMarks(next) {
    root.dataset.hourMarks = next.hour;
    root.classList.toggle('clock--minute-marks', Boolean(next.minute));
    root.classList.toggle('clock--numbers', Boolean(next.numbers));
    root.classList.toggle('clock--dots', Boolean(next.dots));
  }

  setMarks(marks ?? { hour: 'all', minute: true, numbers: false });

  return {
    element: root,

    setMarks,

    /** @param minutes may be fractional, so the idle clock can drift smoothly. */
    setTime(minutes) {
      paint('hour', hourHand, hourHandAngle(minutes));
      paint('minute', minuteHand, minuteHandAngle(minutes));
    },

    /** @param progress 0..1 through the round window (or the real minute, when idle). */
    setSecondProgress(progress) {
      paint('second', secondHand, secondHandAngle(progress));
    },

    setAccent(color) {
      root.style.setProperty('--clock-accent', color);
    },

    /**
     * Spin every hand through several turns and ease out onto `target`.
     * Resolves when the hands have settled.
     */
    scramble(target, durationMs) {
      const landing = {
        hour: hourHandAngle(target),
        minute: minuteHandAngle(target),
        second: 0,
      };

      if (prefersReducedMotion()) {
        paint('hour', hourHand, landing.hour);
        paint('minute', minuteHand, landing.minute);
        paint('second', secondHand, landing.second);
        return Promise.resolve();
      }

      const spins = [
        [hourHand, 'hour', 2],
        [minuteHand, 'minute', 6],
        [secondHand, 'second', 11],
      ];

      const animations = spins.map(([node, name, turns]) => {
        const from = angles[name];
        const to = from + shortestForwardDelta(from, landing[name]) + 360 * turns;
        angles[name] = landing[name];
        return node.animate(
          [{ transform: `rotate(${from}deg)` }, { transform: `rotate(${to}deg)` }],
          { duration: durationMs, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' },
        );
      });

      return Promise.all(animations.map((a) => a.finished.catch(() => {}))).then(() => {
        // Hand the transform back to inline styles so per-frame updates take over.
        animations.forEach((a) => a.cancel());
        paint('hour', hourHand, landing.hour);
        paint('minute', minuteHand, landing.minute);
        paint('second', secondHand, landing.second);
      });
    },
  };
}

function shortestForwardDelta(from, to) {
  return ((to - from) % 360 + 360) % 360;
}
