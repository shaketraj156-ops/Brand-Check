import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { authStore, story } from './storyState';

const HOLD_MS = 1000;
const CIRCUMFERENCE = 2 * Math.PI * 15;
const isPressKey = (event) => event.key === 'Enter' || event.key === ' ';

/**
 * "Hold to authorize". Works with mouse, touch and a held Enter or Space. Assistive
 * technology that sends a plain click, and the still version of the story (`still`),
 * authorize with a single press.
 */
export default function AuthorizeControl({ still }) {
  const authorized = useSyncExternalStore(authStore.subscribe, authStore.get);
  const gaugeRef = useRef(null);
  const frame = useRef(0);

  const showHold = (value) => {
    story.hold = value;
    if (gaugeRef.current) {
      gaugeRef.current.style.strokeDashoffset = String(
        CIRCUMFERENCE * (1 - value)
      );
    }
  };

  const cancel = useCallback(() => {
    window.cancelAnimationFrame(frame.current);
    frame.current = 0;
    // Releasing after success must not empty the gauge.
    if (!authStore.get()) showHold(0);
  }, []);

  const authorize = useCallback(() => {
    window.cancelAnimationFrame(frame.current);
    frame.current = 0;
    story.hold = 0;
    navigator.vibrate?.(35);
    authStore.set(true);
  }, []);

  const begin = () => {
    if (still || frame.current) return;
    const started = performance.now();
    const step = (now) => {
      const value = Math.min(1, (now - started) / HOLD_MS);
      showHold(value);
      if (value >= 1) authorize();
      else frame.current = window.requestAnimationFrame(step);
    };
    frame.current = window.requestAnimationFrame(step);
  };

  useEffect(() => cancel, [cancel]);

  return (
    <div className="mt-5">
      <button
        type="button"
        // Stays focusable afterwards so keyboard users do not lose their place.
        aria-disabled={authorized}
        className={`focus-ring inline-flex touch-none select-none items-center gap-3 rounded-full px-5 py-3 text-base font-bold transition active:scale-[0.98] ${
          authorized
            ? 'bg-brand-lime text-brand-obsidian'
            : 'bg-brand-coral text-brand-obsidian hover:bg-[#f58468]'
        }`}
        onPointerDown={(event) => {
          if (authorized || event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          begin();
        }}
        onPointerUp={cancel}
        onPointerCancel={cancel}
        onBlur={cancel}
        onContextMenu={(event) => event.preventDefault()}
        onKeyDown={(event) => {
          if (!isPressKey(event) || still) return;
          event.preventDefault();
          if (!event.repeat && !authorized) begin();
        }}
        onKeyUp={(event) => {
          if (!isPressKey(event) || still) return;
          event.preventDefault();
          cancel();
        }}
        onClick={(event) => {
          // detail is 0 when no pointer was involved, as with a screen reader.
          if (!authorized && (still || event.detail === 0)) authorize();
        }}
      >
        <svg
          viewBox="0 0 36 36"
          className="h-7 w-7 -rotate-90"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
        >
          <circle cx="18" cy="18" r="15" strokeOpacity="0.25" strokeWidth="4" />
          <circle
            ref={gaugeRef}
            cx="18"
            cy="18"
            r="15"
            strokeWidth="4"
            strokeDasharray={CIRCUMFERENCE}
            style={{ strokeDashoffset: authorized ? 0 : CIRCUMFERENCE }}
          />
        </svg>
        {authorized ? 'Authorized' : still ? 'Authorize' : 'Hold to authorize'}
      </button>

      {authorized && (
        <button
          type="button"
          onClick={() => {
            showHold(0);
            authStore.set(false);
          }}
          className="focus-ring ml-3 rounded px-2 py-1 text-sm font-semibold underline underline-offset-4"
        >
          Undo
        </button>
      )}

      <p className="mt-3 min-h-10 text-sm" aria-live="polite">
        {authorized
          ? 'A person approved this. The rings are locked and the seal is in place.'
          : 'Waiting for a person. Nothing has been applied.'}
      </p>
    </div>
  );
}
