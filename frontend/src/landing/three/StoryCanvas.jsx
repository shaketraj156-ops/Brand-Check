import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { createAnchors } from './anchors';
import Approval from './Approval';
import AuditHelix from './AuditHelix';
import CameraRig from './CameraRig';
import DocumentModel from './DocumentModel';
import Effects from './Effects';
import GridFloor from './GridFloor';
import RingSystem from './RingSystem';
import SourceGraph from './SourceGraph';

const FPS_BOUNDS = () => [42, 1000];

/** Falls back to the static story if the GPU drops the context. */
function ContextGuard({ onLost }) {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener('webglcontextlost', onLost);
    return () => canvas.removeEventListener('webglcontextlost', onLost);
  }, [gl, onLost]);
  return null;
}

/** True while the canvas is on screen and the tab is visible. */
function useActive(ref) {
  const [active, setActive] = useState(true);
  useEffect(() => {
    let onScreen = true;
    const update = () => setActive(onScreen && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      update();
    });
    observer.observe(ref.current);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, [ref]);
  return active;
}

/**
 * Quality only ever steps down, so it cannot flicker between levels:
 * 0 everything, 1 no post effects, 2 simpler rings at 1x resolution.
 */
export default function StoryCanvas({ lite, quality, onDecline, onLost }) {
  const hostRef = useRef(null);
  const veilRef = useRef(null);
  const active = useActive(hostRef);
  const anchors = useMemo(createAnchors, []);
  const [settled, setSettled] = useState(false);

  // Ignore the busy first moments of page load when judging frame rate.
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(true), 2500);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div
      ref={hostRef}
      className="story-canvas absolute inset-0"
      aria-hidden="true"
    >
      <Canvas
        flat
        frameloop={active ? 'always' : 'never'}
        dpr={quality >= 2 ? 1 : [1, 1.5]}
        camera={{ fov: 40, near: 0.1, far: 40, position: [0, 0.7, 8.2] }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          alpha: false,
        }}
      >
        <color attach="background" args={['#0f140f']} />
        <CameraRig veilRef={veilRef} anchors={anchors} />
        <GridFloor />
        <DocumentModel anchors={anchors} />
        <SourceGraph anchors={anchors} />
        <Approval />
        <AuditHelix />
        <RingSystem
          lite={lite}
          detail={!lite && quality < 2}
          anchors={anchors}
        />
        {quality === 0 && !lite && <Effects />}
        {active && settled && quality < 2 && (
          <PerformanceMonitor
            key={quality}
            bounds={FPS_BOUNDS}
            iterations={6}
            onDecline={onDecline}
          />
        )}
        <ContextGuard onLost={onLost} />
      </Canvas>
      {!lite && <div className="film-layer absolute inset-0" />}
      <div
        ref={veilRef}
        className="pointer-events-none absolute inset-0 bg-brand-obsidian opacity-0"
      />
    </div>
  );
}
