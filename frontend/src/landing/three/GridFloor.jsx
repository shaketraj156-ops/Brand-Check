import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, ShaderMaterial } from 'three';
import { ramp, story } from '../storyState';
import { LIME } from './palette';

const vertexShader = /* glsl */ `
  varying vec2 vPos;
  void main() {
    vPos = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uTint;
  uniform float uScan;
  uniform float uOpacity;
  uniform float uTravel;
  varying vec2 vPos;

  float grid(vec2 p) {
    vec2 px = fwidth(p) + 1e-4;
    vec2 d = abs(fract(p - 0.5) - 0.5) / px;
    // Fade lines that would shimmer because cells are close to a pixel wide.
    vec2 keep = 1.0 - smoothstep(0.15, 0.6, px);
    vec2 l = (1.0 - min(d, 1.0)) * keep;
    return max(l.x, l.y);
  }

  void main() {
    float fade = 1.0 - smoothstep(3.0, 13.0, length(vPos));
    vec2 world = vPos + vec2(0.0, uTravel);
    float lines = grid(world * 1.6) * 0.13 + grid(world * 0.32) * 0.28;
    float d = vPos.y - uScan;
    float sweep = exp(-d * d * 26.0) * 0.9 + exp(-max(-d, 0.0) * 1.4) * step(d, 0.0) * 0.10;
    gl_FragColor = vec4(uTint * (lines + sweep * (0.35 + lines)) * fade * uOpacity, 1.0);
    #include <colorspace_fragment>
  }
`;

const createFloorMaterial = () =>
  new ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
    uniforms: {
      uTint: { value: LIME.clone() },
      uScan: { value: -14 },
      uOpacity: { value: 1 },
      uTravel: { value: 0 },
    },
  });

/** Holographic floor. The boot scanline crosses it once and wakes the rings. */
export default function GridFloor() {
  const meshRef = useRef(null);
  const material = useMemo(createFloorMaterial, []);
  useEffect(() => () => material.dispose(), [material]);

  useFrame(({ camera }) => {
    // The floor travels with the camera while its lines stay put in the world.
    const z = Math.min(0, camera.position.z - 8);
    meshRef.current.position.z = z;
    material.uniforms.uTravel.value = -z;
    material.uniforms.uScan.value = -9 + Math.min(story.clock / 2, 1) * 23;
    material.uniforms.uOpacity.value = 1 - 0.55 * ramp(story.time, 1.9, 2.3);
  });

  return (
    <mesh
      ref={meshRef}
      material={material}
      rotation-x={-Math.PI / 2}
      position-y={-2.1}
    >
      <planeGeometry args={[28, 28]} />
    </mesh>
  );
}
