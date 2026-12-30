import { useEffect } from 'react';
import { setStoryTarget, story } from './storyState';

/** Height of the sticky site header, which the story sits beneath. */
export const HEADER_HEIGHT = 74;

/** Maps native scroll position to story time using the real [data-scene] sections. */
export function useStoryProgress(rootRef, enabled) {
  useEffect(() => {
    const root = rootRef.current;
    if (!enabled || !root) return undefined;
    const sections = [...root.querySelectorAll('[data-scene]')];
    let frame = 0;

    const measure = () => {
      frame = 0;
      const last = sections.length - 1;
      let value = 0;
      sections.forEach((section, i) => {
        const rect = section.getBoundingClientRect();
        const scrolled = HEADER_HEIGHT - rect.top;
        // The last scene finishes when the pinned view lets go, not when it leaves.
        const pinned = i === last ? window.innerHeight - HEADER_HEIGHT : 0;
        const local = scrolled / Math.max(1, rect.height - pinned);
        if (local > 0) value = i + Math.min(1, local);
      });
      setStoryTarget(value, sections.length);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };

    measure();
    story.time = story.target;
    window.addEventListener('scroll', schedule, { passive: true });
    const observer = new ResizeObserver(schedule);
    observer.observe(root);
    return () => {
      window.removeEventListener('scroll', schedule);
      observer.disconnect();
      window.cancelAnimationFrame(frame);
    };
  }, [rootRef, enabled]);
}
