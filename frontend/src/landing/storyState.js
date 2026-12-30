/**
 * Shared story state. Per-frame values are plain mutable fields so scrolling never
 * re-renders React; only the scene index is published to subscribers.
 *
 * "Story time" runs 0..SCENES.length: the integer part is the scene, the fraction is
 * how far through it the reader has scrolled.
 */
export const story = {
  target: 0,
  time: 0,
  /**
   * Seconds the canvas has been running. Use this rather than the fiber clock, which
   * restarts from zero every time the canvas pauses off screen.
   */
  clock: 0,
  velocity: 0,
  drag: 0,
  dragTarget: 0,
  /** 0..1 while the authorize button is held down. */
  hold: 0,
  /** 0..1 as the approval seal comes down, eased by the canvas. */
  auth: 0,
  /** DOM labels the canvas pins to 3D anchors, keyed by anchor name. */
  tags: new Map(),
};

/** A tiny observable value for the few things React does need to react to. */
function createStore(value) {
  const listeners = new Set();
  return {
    get: () => value,
    set(next) {
      if (next === value) return;
      value = next;
      listeners.forEach((listener) => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** Index of the scene on screen. */
export const sceneStore = createStore(0);
/** How many tunnel rings the camera has reached. */
export const stepStore = createStore(0);
/** True once a person has completed "Hold to authorize". */
export const authStore = createStore(false);

export function setStoryTarget(value, sceneCount) {
  story.target = value;
  sceneStore.set(
    Math.min(sceneCount - 1, Math.max(0, Math.floor(value + 0.25)))
  );
}

export const clamp01 = (x) => Math.min(1, Math.max(0, x));

/** Smooth 0..1 ramp as `x` moves from `a` to `b`. */
export function ramp(x, a, b) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

export const mix = (a, b, t) => a + (b - a) * t;

/** Frame-rate independent smoothing. */
export const damp = (a, b, lambda, dt) => mix(a, b, 1 - Math.exp(-lambda * dt));
