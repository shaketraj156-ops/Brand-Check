/**
 * Picks how much of the story a device gets:
 *  - full:   ten rings, post effects, HUD
 *  - lite:   five rings, no post effects (capable phones and tablets)
 *  - static: illustrated panels, no WebGL download at all
 * `?story=full|lite|static` overrides the choice for review and testing.
 */
function hasHardwareWebGL() {
  try {
    const gl = document
      .createElement('canvas')
      .getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function detectTier() {
  // Reduced motion always wins, including over the override.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    return 'static';

  const forced = new URLSearchParams(window.location.search).get('story');
  if (['full', 'lite', 'static'].includes(forced)) return forced;

  const memory = navigator.deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 8;
  if (memory < 4 || cores < 4 || navigator.connection?.saveData)
    return 'static';
  // Scene panels need this much height to fit in the pinned view.
  if (window.innerHeight < 560) return 'static';
  if (!hasHardwareWebGL()) return 'static';

  const coarse = window.matchMedia('(pointer: coarse)').matches;
  return coarse || window.innerWidth < 1024 ? 'lite' : 'full';
}
