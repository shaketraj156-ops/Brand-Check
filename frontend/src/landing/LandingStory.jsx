import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { detectTier } from './deviceTier';
import HeroCopy from './HeroCopy';
import RingFigure from './RingFigure';
import { SCENE_PANELS } from './ScenePanels';
import { SCENES } from './storyData';
import { useStoryProgress } from './useStoryProgress';

const CinematicStory = lazy(() => import('./CinematicStory'));

const PINNED = 'sticky top-[74px] h-[calc(100svh-74px)]';
const FIRST_INPUT = ['scroll', 'pointerdown', 'keydown'];

/** A failed chunk download or shader error must never take the page down with it. */
class StoryBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Holds the 3D download back until the page itself is ready. Desktops start once the
 * browser is idle after load; phones wait for the first scroll, tap or key press.
 */
function useDeferredStart(tier) {
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (tier === 'static' || started) return undefined;
    const start = () => setStarted(true);

    if (tier === 'lite') {
      if (window.scrollY > 0) start();
      FIRST_INPUT.forEach((type) =>
        window.addEventListener(type, start, { passive: true })
      );
      return () =>
        FIRST_INPUT.forEach((type) => window.removeEventListener(type, start));
    }

    let idle = 0;
    const whenIdle = () => {
      idle = window.requestIdleCallback
        ? window.requestIdleCallback(start, { timeout: 1500 })
        : window.setTimeout(start, 300);
    };
    if (document.readyState === 'complete') whenIdle();
    else window.addEventListener('load', whenIdle, { once: true });
    return () => {
      window.removeEventListener('load', whenIdle);
      (window.cancelIdleCallback ?? window.clearTimeout)(idle);
    };
  }, [tier, started]);

  return started;
}

export default function LandingStory() {
  const rootRef = useRef(null);
  const [tier, setTier] = useState(detectTier);
  const started = useDeferredStart(tier);
  const goStatic = useCallback(() => setTier('static'), []);

  // Honour the setting if it is switched on while the page is open.
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => query.matches && goStatic();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, [goStatic]);

  const cinematic = tier !== 'static';
  const lite = tier === 'lite';
  useStoryProgress(rootRef, cinematic);

  return (
    <section
      ref={rootRef}
      aria-label="How BrandCheck works"
      className="relative z-10 -mx-4 -mt-1.5 bg-brand-obsidian text-white sm:-mx-8 sm:-mt-2 lg:-mx-12"
    >
      {cinematic && (
        <div className="absolute inset-0">
          <div className={`story-frame overflow-hidden ${PINNED}`}>
            {started && (
              <StoryBoundary onError={goStatic}>
                <Suspense fallback={null}>
                  <CinematicStory
                    rootRef={rootRef}
                    lite={lite}
                    onLost={goStatic}
                  />
                </Suspense>
              </StoryBoundary>
            )}
          </div>
        </div>
      )}

      <div
        className={cinematic ? 'relative' : 'relative lg:grid lg:grid-cols-2'}
      >
        {SCENES.map(({ id, vh, liteVh }) => {
          const ScenePanel = SCENE_PANELS[id];
          return (
            <div
              key={id}
              data-scene={id}
              className={
                !cinematic && (id === 'boot' || id === 'outro')
                  ? 'lg:col-span-2'
                  : undefined
              }
              style={
                cinematic ? { height: `${lite ? liteVh : vh}svh` } : undefined
              }
            >
              <div
                className={`relative flex px-5 sm:px-10 lg:px-20 ${
                  cinematic
                    ? `${PINNED} ${id === 'boot' ? 'items-center' : 'items-end pb-6 lg:items-center lg:pb-0'}`
                    : 'items-center justify-between gap-12 py-10 lg:py-14'
                }`}
              >
                {id === 'boot' && cinematic && (
                  <div className="hero-scrim" aria-hidden="true" />
                )}
                <div className="relative">
                  {ScenePanel ? (
                    <ScenePanel still={!cinematic} />
                  ) : (
                    <HeroCopy />
                  )}
                </div>
                {id === 'boot' && !cinematic && (
                  <RingFigure className="hidden w-full max-w-lg shrink lg:block" />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
