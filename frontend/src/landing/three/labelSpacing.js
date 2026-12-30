import { clamp01, mix } from '../storyState';

const GAP = 4;
/** Labels start making room this many pixels before they touch, so nothing jumps. */
const EASE_IN = 24;

/**
 * Returns the y for a label at (x, y) that keeps it above every label already in `placed`,
 * then records it there. Labels that are clear of each other sideways are left alone.
 */
export function placeAbove(placed, x, y, width, height) {
  let top = y;
  placed.forEach((other) => {
    const overlap =
      Math.min(x + width, other.x + other.width) - Math.max(x, other.x);
    const amount = clamp01((overlap + EASE_IN) / EASE_IN);
    top = Math.min(top, mix(top, other.y - height - GAP, amount));
  });
  placed.push({ x, y: top, width });
  return top;
}
