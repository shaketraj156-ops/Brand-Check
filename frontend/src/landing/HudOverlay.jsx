import { Fragment, useEffect, useSyncExternalStore } from 'react';
import {
  domAnimation,
  LazyMotion,
  m as Motion,
  useAnimationFrame,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  AUDIT_EVENTS,
  CAPABILITIES,
  CATEGORIES,
  FINDINGS,
  LAYERS,
  SCENES,
  TOTAL_SCENES,
} from './storyData';
import { sceneStore, story } from './storyState';

const CORNERS = [
  'left-4 top-4',
  'right-4 top-4 rotate-90',
  'right-4 bottom-4 rotate-180',
  'left-4 bottom-4 -rotate-90',
];
const SOFT = { stiffness: 60, damping: 18, mass: 0.6 };
const QUICK = { stiffness: 420, damping: 34, mass: 0.4 };
const pad = (n) => String(n).padStart(2, '0');

const registerTag = (name) => (element) => {
  if (element) story.tags.set(name, element);
  else story.tags.delete(name);
};

function Tag({ name, className, children }) {
  return (
    <div ref={registerTag(name)} className="absolute left-0 top-0 opacity-0">
      <span
        className={`absolute whitespace-nowrap rounded-md border px-2.5 py-1 ${className}`}
      >
        {children}
      </span>
    </div>
  );
}

/**
 * Decorative instrument layer. It is aria-hidden as a whole because every fact it shows is
 * also written out in the scene panels.
 */
export default function HudOverlay({ rootRef, lite, quality }) {
  const scene = useSyncExternalStore(sceneStore.subscribe, sceneStore.get);
  const progress = useMotionValue(0);
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const reticleOpacity = useMotionValue(0);
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);

  const x = useSpring(pointerX, QUICK);
  const y = useSpring(pointerY, QUICK);
  const nearX = useSpring(tiltX, SOFT);
  const nearY = useSpring(tiltY, SOFT);
  const farX = useTransform(nearX, (v) => v * -0.5);
  const farY = useTransform(nearY, (v) => v * -0.5);
  const percent = useTransform(progress, (v) => `${Math.round(v * 100)}%`);

  useAnimationFrame(() => progress.set(story.target / SCENES.length));

  useEffect(() => {
    const root = rootRef.current;
    if (lite || !root) return undefined;
    const move = (event) => {
      const frame = root.querySelector('.story-frame').getBoundingClientRect();
      pointerX.set(event.clientX - frame.left);
      pointerY.set(event.clientY - frame.top);
      tiltX.set((event.clientX / window.innerWidth - 0.5) * 12);
      tiltY.set((event.clientY / window.innerHeight - 0.5) * 12);
      reticleOpacity.set(
        event.target.closest('a, button, [data-panel]') ? 0 : 1
      );
    };
    const leave = () => reticleOpacity.set(0);
    root.addEventListener('pointermove', move, { passive: true });
    root.addEventListener('pointerleave', leave);
    return () => {
      root.removeEventListener('pointermove', move);
      root.removeEventListener('pointerleave', leave);
    };
  }, [rootRef, lite, pointerX, pointerY, tiltX, tiltY, reticleOpacity]);

  return (
    <LazyMotion features={domAnimation} strict>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-hud-text"
      >
        {/* Far layer: corner brackets draw themselves in */}
        <Motion.div style={{ x: farX, y: farY }} className="absolute inset-0">
          {CORNERS.map((position) => (
            <svg
              key={position}
              viewBox="0 0 32 32"
              className={`absolute h-6 w-6 text-brand-lime/60 sm:h-8 sm:w-8 ${position}`}
            >
              <Motion.path
                d="M1 31V1h30"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{
                  duration: 0.9,
                  delay: 0.25,
                  ease: [0.22, 1, 0.36, 1],
                }}
              />
            </svg>
          ))}
        </Motion.div>

        {/* Labels pinned to the 3D scene */}
        {!lite && (
          <>
            {LAYERS.map((layer) => (
              <Tag
                key={layer.id}
                name={`layer-${layer.id}`}
                className="bottom-2 left-0 border-hud-line bg-hud-panel"
              >
                {layer.name}
              </Tag>
            ))}
            {FINDINGS.map((finding) => (
              <Tag
                key={finding.id}
                name={`tag-${finding.id}`}
                className={`-translate-x-1/2 border-brand-coral/60 bg-hud-panel ${
                  finding.id === 'a' ? 'bottom-0' : 'top-0'
                }`}
              >
                <span className="normal-case">“{finding.phrase}”</span>
                <span className="text-brand-coral">
                  {' '}
                  · {finding.severity} ·{' '}
                </span>
                {finding.id === 'a' ? finding.ruleId : finding.status}
              </Tag>
            ))}
            {CAPABILITIES.map((capability, i) => (
              <Tag
                key={capability}
                name={`cap-${i}`}
                className="-translate-x-1/2 -translate-y-1/2 border-hud-line bg-hud-panel text-[13px] normal-case tracking-normal"
              >
                <span className="text-brand-lime">{i + 1}</span> {capability}
              </Tag>
            ))}
            {CATEGORIES.map((category, i) => (
              <Tag
                key={category}
                name={`hub-${i}`}
                className="left-3 -translate-y-1/2 border-transparent bg-hud-panel"
              >
                {category}
              </Tag>
            ))}
            {FINDINGS.map((finding) => (
              <Fragment key={finding.id}>
                <Tag
                  name={`from-${finding.id}`}
                  className="bottom-3 left-0 border-brand-coral/60 bg-hud-panel normal-case"
                >
                  “{finding.phrase}”
                </Tag>
                <Tag
                  name={`to-${finding.id}`}
                  className="left-4 -translate-y-1/2 border-brand-coral/60 bg-hud-panel"
                >
                  {finding.id === 'a'
                    ? `${finding.ruleId} · Banned terms`
                    : 'No approved source'}
                </Tag>
              </Fragment>
            ))}
            {AUDIT_EVENTS.map((event, i) => (
              <Tag
                key={event}
                name={`event-${i}`}
                className="top-0 -translate-x-1/2 border-hud-line bg-hud-panel normal-case tracking-normal"
              >
                {event}
              </Tag>
            ))}
          </>
        )}

        {/* Near layer: readouts */}
        <Motion.div style={{ x: nearX, y: nearY }} className="absolute inset-0">
          <div className="absolute right-8 top-8 rounded-md bg-hud-panel px-2.5 py-1 sm:right-14">
            <span className="text-brand-lime">
              {pad(Math.min(scene + 1, TOTAL_SCENES))}
            </span>{' '}
            / {pad(TOTAL_SCENES)}
            <span className="hidden sm:inline"> · {SCENES[scene].name}</span>
          </div>
          <div className="absolute bottom-7 right-14 hidden items-center gap-3 rounded-md bg-hud-panel px-2.5 py-1.5 lg:flex">
            <span>
              {quality === 0
                ? 'Render full'
                : quality === 1
                  ? 'Render light'
                  : 'Render minimal'}
            </span>
            <Motion.span className="w-9 text-right tabular-nums">
              {percent}
            </Motion.span>
            <svg viewBox="0 0 36 36" className="h-8 w-8 -rotate-90">
              <circle
                cx="18"
                cy="18"
                r="15"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.2"
                strokeWidth="2"
              />
              <Motion.circle
                cx="18"
                cy="18"
                r="15"
                fill="none"
                stroke="#d4ff32"
                strokeWidth="2"
                style={{ pathLength: progress }}
              />
            </svg>
          </div>
        </Motion.div>

        {!lite && (
          <Motion.svg
            viewBox="0 0 48 48"
            style={{ x, y, opacity: reticleOpacity }}
            className="absolute -left-6 -top-6 h-12 w-12 text-brand-lime"
          >
            <circle
              cx="24"
              cy="24"
              r="15"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.55"
              strokeDasharray="6 5.8"
            />
            <path
              d="M24 3v7M24 38v7M3 24h7M38 24h7"
              stroke="currentColor"
              strokeOpacity="0.8"
            />
          </Motion.svg>
        )}
      </div>
    </LazyMotion>
  );
}
