import { useCallback, useEffect, useState } from 'react';
import Lenis from 'lenis';
import HudOverlay from './HudOverlay';
import StoryCanvas from './three/StoryCanvas';
import { story } from './storyState';

const MAX_DRAG = 0.6;

/** Eases wheel input only. Touch, keyboard and the scrollbar stay fully native. */
function useSmoothScroll(enabled) {
  useEffect(() => {
    if (!enabled) return undefined;
    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.12,
    });
    return () => lenis.destroy();
  }, [enabled]);
}

/** Dragging empty space tilts the document model a little; it springs back on release. */
function useDragTilt(rootRef, enabled) {
  useEffect(() => {
    const root = rootRef.current;
    if (!enabled || !root) return undefined;
    let startX = null;
    const down = (event) => {
      if (event.button !== 0 || event.target.closest('a, button, [data-panel]'))
        return;
      startX = event.clientX;
    };
    const move = (event) => {
      if (startX === null) return;
      const tilt = ((event.clientX - startX) / window.innerWidth) * 2.4;
      story.dragTarget = Math.max(-MAX_DRAG, Math.min(MAX_DRAG, tilt));
    };
    const up = () => {
      startX = null;
      story.dragTarget = 0;
    };
    root.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      up();
      root.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [rootRef, enabled]);
}

/** Everything that needs WebGL or motion libraries. Loaded lazily by LandingStory. */
export default function CinematicStory({ rootRef, lite, onLost }) {
  const [quality, setQuality] = useState(0);
  const decline = useCallback(() => setQuality((q) => Math.min(2, q + 1)), []);

  useSmoothScroll(!lite);
  useDragTilt(rootRef, !lite);

  return (
    <>
      <StoryCanvas
        lite={lite}
        quality={quality}
        onDecline={decline}
        onLost={onLost}
      />
      <HudOverlay
        rootRef={rootRef}
        lite={lite}
        quality={lite ? Math.max(1, quality) : quality}
      />
    </>
  );
}
