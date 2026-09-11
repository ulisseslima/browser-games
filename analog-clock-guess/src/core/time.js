import { DIAL_MINUTES } from './config.js';

/** Wrap any minute count onto the 12-hour dial. */
export function normalizeTime(minutes) {
  return ((minutes % DIAL_MINUTES) + DIAL_MINUTES) % DIAL_MINUTES;
}

/** Shortest distance between two dial positions, so 12:02 and 11:58 are 4 apart. */
export function circularDiff(a, b) {
  const d = Math.abs(normalizeTime(a) - normalizeTime(b));
  return Math.min(d, DIAL_MINUTES - d);
}

export function randomTime(rng = Math.random) {
  return Math.floor(rng() * DIAL_MINUTES);
}

/** A random time at least `minGap` minutes away from `previous`, to avoid near-repeats. */
export function randomTimeAwayFrom(previous, minGap = 30, rng = Math.random) {
  if (previous === null || previous === undefined) return randomTime(rng);
  // Pick inside the band that excludes ±minGap around `previous`.
  const span = DIAL_MINUTES - (minGap * 2 + 1);
  const offset = minGap + 1 + Math.floor(rng() * span);
  return normalizeTime(previous + offset);
}

export function toHourMinute(minutes) {
  const t = normalizeTime(minutes);
  const hour = Math.floor(t / 60);
  return { hour: hour === 0 ? 12 : hour, minute: t % 60 };
}

export function fromHourMinute(hour, minute) {
  return normalizeTime((hour % 12) * 60 + minute);
}

export function formatTime(minutes) {
  const { hour, minute } = toHourMinute(minutes);
  return `${hour}:${String(minute).padStart(2, '0')}`;
}

/**
 * Parse a numpad buffer of 1-4 digits. The buffer is right-aligned, so "141" and
 * "0141" both mean 1:41. Hour "00" means 12, so "0000" is 12:00.
 * @returns {{ok: true, value: number} | {ok: false, reason: 'empty'|'hour'|'minute'}}
 */
export function parseDigits(digits) {
  if (!/^\d{1,4}$/.test(digits)) return { ok: false, reason: 'empty' };
  const padded = digits.padStart(4, '0');
  const hour = Number(padded.slice(0, 2));
  const minute = Number(padded.slice(2));
  if (minute > 59) return { ok: false, reason: 'minute' };
  if (hour > 12) return { ok: false, reason: 'hour' };
  return { ok: true, value: fromHourMinute(hour === 0 ? 12 : hour, minute) };
}

/** Render a partial buffer as a fixed-width display, e.g. "41" -> "--:41". */
export function formatBuffer(digits) {
  const slots = digits.padStart(4, '-');
  return `${slots.slice(0, 2)}:${slots.slice(2)}`;
}

// --- Hand geometry -------------------------------------------------------
// `minutes` may be fractional so the live clock can move smoothly.

export function hourHandAngle(minutes) {
  return (minutes / DIAL_MINUTES) * 360;
}

export function minuteHandAngle(minutes) {
  return ((minutes % 60) / 60) * 360;
}

/** @param progress 0..1 through the round window. */
export function secondHandAngle(progress) {
  return progress * 360;
}

/** Current wall-clock time as fractional dial minutes. */
export function timeFromDate(date = new Date()) {
  return (
    (date.getHours() % 12) * 60 +
    date.getMinutes() +
    date.getSeconds() / 60 +
    date.getMilliseconds() / 60_000
  );
}
