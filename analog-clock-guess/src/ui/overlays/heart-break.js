import { HEARTS_PER_PLAYER } from '../../core/config.js';
import { clear, el, prefersReducedMotion, svg } from '../dom.js';

const SHARDS = 8;
const HEART_PATH =
  'M50,86 C50,86 12,58 12,33 C12,18 24,10 35,10 C43,10 48,15 50,20 ' +
  'C52,15 57,10 65,10 C76,10 88,18 88,33 C88,58 50,86 50,86 Z';

let shardIds = 0;

/** A heart split into wedges, each of which can fly off on its own. */
function shatteringHeart() {
  const uid = `shard-${(shardIds += 1)}`;
  const defs = svg('defs');
  const root = svg('svg', { class: 'heart heart--breaking', viewBox: '0 0 100 100' }, [defs]);

  for (let i = 0; i < SHARDS; i += 1) {
    const from = (i / SHARDS) * Math.PI * 2 - Math.PI / 2;
    const to = ((i + 1) / SHARDS) * Math.PI * 2 - Math.PI / 2;
    const cx = 50;
    const cy = 45;
    const r = 140;
    const points = [
      [cx, cy],
      [cx + Math.cos(from) * r, cy + Math.sin(from) * r],
      [cx + Math.cos((from + to) / 2) * r, cy + Math.sin((from + to) / 2) * r],
      [cx + Math.cos(to) * r, cy + Math.sin(to) * r],
    ];

    const clipId = `${uid}-${i}`;
    defs.appendChild(
      svg('clipPath', { id: clipId }, [
        svg('polygon', { points: points.map((p) => p.join(',')).join(' ') }),
      ]),
    );

    const mid = (from + to) / 2;
    const shard = svg('g', { class: 'heart-shard', 'clip-path': `url(#${clipId})` }, [
      svg('path', { d: HEART_PATH }),
    ]);
    // Travel is in user units of the 100-wide viewBox, so keep it modest or the
    // pieces fly off across the whole screen.
    shard.dataset.dx = (Math.cos(mid) * 22).toFixed(1);
    shard.dataset.dy = (Math.sin(mid) * 22).toFixed(1);
    root.appendChild(shard);
  }

  return root;
}

function heartIcon(className) {
  return svg('svg', { class: `heart ${className}`, viewBox: '0 0 100 100' }, [
    svg('path', { d: HEART_PATH }),
  ]);
}

/** Static row of hearts, dimmed once spent. */
export function heartsRow(remaining, total = HEARTS_PER_PLAYER) {
  const row = el('div', { class: 'hearts', 'aria-label': `${remaining} lives left` });
  for (let i = 0; i < total; i += 1) {
    row.appendChild(heartIcon(i < remaining ? 'heart--full' : 'heart--spent'));
  }
  return row;
}

/**
 * Plays the wrong-answer overlay: one heart shatters, the survivors settle below.
 * @returns a promise that resolves once the animation is done.
 */
export function playHeartBreak(host, { heartsLeft, durationMs, message, detail }) {
  clear(host);
  host.hidden = false;
  host.classList.add('overlay--wrong');

  const heart = shatteringHeart();
  const card = el('div', { class: 'break-card' }, [
    heart,
    el('p', { class: 'break-title', text: message }),
    detail ? el('p', { class: 'break-detail', text: detail }) : null,
    heartsRow(Math.max(0, heartsLeft)),
  ]);
  host.appendChild(card);

  const reduced = prefersReducedMotion();
  const shards = [...heart.querySelectorAll('.heart-shard')];
  const animations = [];

  if (!reduced) {
    for (const shard of shards) {
      const dx = Number(shard.dataset.dx);
      const dy = Number(shard.dataset.dy);
      const spin = (Math.random() - 0.5) * 120;
      animations.push(
        shard.animate(
          [
            { transform: 'translate(0, 0) rotate(0deg)', opacity: 1, offset: 0 },
            { transform: 'translate(0, 0) rotate(0deg)', opacity: 1, offset: 0.25 },
            {
              transform: `translate(${dx}px, ${dy}px) rotate(${spin}deg)`,
              opacity: 0,
              offset: 1,
            },
          ],
          { duration: durationMs, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)', fill: 'forwards' },
        ),
      );
    }
    animations.push(
      card.animate(
        [
          { transform: 'scale(0.8)', opacity: 0 },
          { transform: 'scale(1.06)', opacity: 1, offset: 0.18 },
          { transform: 'scale(1)', opacity: 1, offset: 0.3 },
          { transform: 'scale(1)', opacity: 1, offset: 0.8 },
          { transform: 'scale(0.98)', opacity: 0 },
        ],
        { duration: durationMs, easing: 'ease-out', fill: 'forwards' },
      ),
    );
  }

  return Promise.all(animations.map((a) => a.finished.catch(() => {}))).then(() => {
    host.classList.remove('overlay--wrong');
    host.hidden = true;
    clear(host);
  });
}

export { heartIcon };
