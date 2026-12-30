import { useEffect, useRef } from 'react';

/**
 * Page progress bar and the warm backdrop behind the light sections. Writes one CSS
 * variable per frame instead of React state, so scrolling does not re-render the page.
 */
export default function SunsetBackdrop() {
  const barRef = useRef(null);
  const skyRef = useRef(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const root = document.documentElement;
      const range = root.scrollHeight - root.clientHeight;
      const ratio =
        range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0;
      barRef.current.style.transform = `scaleX(${ratio})`;
      skyRef.current.style.setProperty('--sun', ratio.toFixed(4));
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    return () => {
      window.removeEventListener('scroll', schedule);
      window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div>
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px]"
        aria-hidden="true"
      >
        <div
          ref={barRef}
          className="h-full w-full origin-left bg-gradient-to-r from-brand-lime via-[#fbbf24] to-brand-coral"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      <div
        ref={skyRef}
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        style={{ '--sun': 0 }}
        aria-hidden="true"
      >
        <div
          className="absolute inset-0 bg-gradient-to-b from-transparent via-[#fef3c7]/35 to-[#fde2d8]/55"
          style={{ opacity: 'calc(var(--sun) * 1.15)' }}
        />
        <div
          className="absolute right-[-6%] top-[12vh] h-[420px] w-[420px] rounded-full bg-gradient-to-br from-[#fbbf24]/30 via-brand-coral/25 to-transparent blur-3xl"
          style={{
            transform:
              'translate3d(calc(var(--sun) * -28vw), calc(var(--sun) * 38vh), 0) scale(calc(1 + var(--sun) * 0.25))',
            opacity: 'calc(0.2 + var(--sun) * 0.7)',
          }}
        />
        <div
          className="absolute bottom-[8vh] left-[-8%] h-[380px] w-[380px] rounded-full bg-gradient-to-tr from-brand-coral/25 via-[#fb923c]/20 to-transparent blur-3xl"
          style={{
            transform:
              'translate3d(calc(var(--sun) * 18vw), calc(var(--sun) * -14vh), 0)',
            opacity: 'calc(0.1 + var(--sun) * 0.75)',
          }}
        />
      </div>
    </div>
  );
}
