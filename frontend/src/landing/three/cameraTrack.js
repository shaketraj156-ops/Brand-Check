import { APPROVAL_Z, BADGE_Z, GRAPH_Z } from './layout';

/**
 * Camera keys: story time, position, look-at point, and `fit`, which says how much a tall
 * screen may back away from the subject (0 while flying through something).
 */
const KEYS = [
  [0, [0, 0.7, 8.2], [0, 0, 0], 1],
  [0.5, [-0.9, 0.9, 7.6], [0, 0, 0], 1],
  [1, [-1.4, 1.1, 7.4], [0, 0, 0], 1],
  [1.5, [0.9, 0.9, 7.8], [0, 0, 0], 1],
  [2, [0.5, 0.3, 6.6], [0, 0, 0], 1],
  [2.5, [0, 0, 5.6], [0, 0, 0], 1],
  [2.9, [0, 0, 5.2], [0, 0, 0], 1],
  [3.12, [0, 0, 2], [0, 0, -8], 0],
  [3.74, [0, 0, -21], [0, 0, -31], 0],
  [4, [-0.6, 0.3, GRAPH_Z + 7.6], [0, 0, GRAPH_Z], 1],
  [4.55, [0.9, 0.5, GRAPH_Z + 7], [0, 0, GRAPH_Z], 1],
  [4.75, [0.2, 0.1, GRAPH_Z + 4.6], [0, 0, GRAPH_Z - 6], 0],
  [5, [0, 0, APPROVAL_Z + 7.8], [0, 0, APPROVAL_Z], 1],
  [5.6, [0, 0, APPROVAL_Z + 7.2], [0, 0, APPROVAL_Z], 1],
  [5.72, [0, 0, APPROVAL_Z + 5.5], [0, 0, APPROVAL_Z - 4], 0],
  [6, [0, 0, -53], [0, 0, -63], 0],
  [6.64, [0, 0, -73], [0, 0, -83], 0],
  [7, [0, 0.2, BADGE_Z + 7], [0, 0, BADGE_Z], 1],
  [7.6, [0, 0.5, BADGE_Z + 9], [0, 0, BADGE_Z], 1],
  [8, [0, 0.5, BADGE_Z + 9.4], [0, 0, BADGE_Z], 1],
];

const times = KEYS.map(([time]) => time);
const channels = KEYS.map(([, eye, look, fit]) => [...eye, ...look, fit]);

/**
 * Monotone cubic tangents (harmonic mean of neighbouring slopes). Unlike a plain spline,
 * the camera never overshoots a key, so it cannot drift back out of a scene it holds on.
 */
const tangents = channels.map((values, k) =>
  values.map((value, c) => {
    if (k === 0 || k === KEYS.length - 1) return 0;
    const before = (value - channels[k - 1][c]) / (times[k] - times[k - 1]);
    const after = (channels[k + 1][c] - value) / (times[k + 1] - times[k]);
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  })
);

/** Fills `eye` and `look` for story time `s` and returns `fit`. */
export function sampleCamera(s, eye, look) {
  const t = Math.min(times[times.length - 1], Math.max(0, s));
  let k = 0;
  while (k < times.length - 2 && t > times[k + 1]) k += 1;
  const span = times[k + 1] - times[k];
  const u = (t - times[k]) / span;
  const u2 = u * u;
  const u3 = u2 * u;
  const at = (c) =>
    (2 * u3 - 3 * u2 + 1) * channels[k][c] +
    (u3 - 2 * u2 + u) * span * tangents[k][c] +
    (3 * u2 - 2 * u3) * channels[k + 1][c] +
    (u3 - u2) * span * tangents[k + 1][c];
  eye.set(at(0), at(1), at(2));
  look.set(at(3), at(4), at(5));
  return at(6);
}
