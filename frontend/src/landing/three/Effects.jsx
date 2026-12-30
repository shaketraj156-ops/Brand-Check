import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  Bloom,
  ChromaticAberration,
  EffectComposer,
} from '@react-three/postprocessing';
import { UnsignedByteType, Vector2 } from 'three';
import { sceneStore } from '../storyState';

const PULSE_SECONDS = 0.35;
const PULSE_GAP_MS = 1000;

/**
 * Bloom plus a brief aberration pulse on scene changes. The threshold sits between the dark
 * surfaces and the emissive lines, so only lines glow.
 *
 * Tuned on integrated graphics: scene colours never exceed 1, so 8-bit buffers are enough,
 * and the shaders anti-alias their own lines, so multisampling is off. Vignette and grain
 * are CSS layers for the same reason.
 */
export default function Effects() {
  const offset = useMemo(() => new Vector2(0, 0), []);
  const pulse = useRef(0);

  useEffect(() => {
    let last = -PULSE_GAP_MS;
    return sceneStore.subscribe(() => {
      const now = performance.now();
      if (now - last < PULSE_GAP_MS) return;
      last = now;
      pulse.current = 1;
    });
  }, []);

  useFrame((_state, dt) => {
    pulse.current = Math.max(0, pulse.current - dt / PULSE_SECONDS);
    offset.setScalar(Math.sin(Math.PI * pulse.current) * 0.0022);
  });

  return (
    <EffectComposer multisampling={0} frameBufferType={UnsignedByteType}>
      <Bloom
        mipmapBlur
        luminanceThreshold={0.26}
        luminanceSmoothing={0.1}
        intensity={0.55}
        radius={0.65}
        levels={6}
      />
      <ChromaticAberration
        offset={offset}
        radialModulation={false}
        modulationOffset={0}
      />
    </EffectComposer>
  );
}
