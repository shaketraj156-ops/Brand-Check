import { ShaderMaterial } from 'three';
import { OBSIDIAN, OBSIDIAN_CARD } from './palette';

const vertexShader = /* glsl */ `
  attribute vec3 aTint;
  attribute vec4 aState; // radius, wake, lock pulse, seed
  attribute vec4 aDial;  // tick count, spin phase, trail strength (or -fill), trail head

  varying vec2 vUv;
  varying vec3 vTint;
  varying vec4 vState;
  varying vec4 vDial;
  varying float vRim;
  varying float vDepth;

  void main() {
    vUv = uv;
    vTint = aTint;
    vState = aState;
    vDial = aDial;

    // The shared torus has radius 1. Move each vertex out to this ring's radius while
    // keeping the tube the same thickness, and flatten it into a dial-like band.
    float angle = uv.x * 6.28318530718;
    vec3 outward = vec3(cos(angle), sin(angle), 0.0);
    vec3 tube = position - outward;
    float swell = 1.0 + aState.z * 0.5;
    float radial = dot(tube, outward) * 1.7 * swell;
    vec3 local = outward * (aState.x + radial) + vec3(0.0, 0.0, tube.z * 0.55 * swell);

    vec4 view = modelViewMatrix * instanceMatrix * vec4(local, 1.0);
    vec3 n = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal);
    vRim = 1.0 - abs(dot(n, normalize(-view.xyz)));
    vDepth = -view.z;
    gl_Position = projectionMatrix * view;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uBody;
  uniform vec3 uFog;
  uniform float uDetail;

  varying vec2 vUv;
  varying vec3 vTint;
  varying vec4 vState;
  varying vec4 vDial;
  varying float vRim;
  varying float vDepth;

  float hash(float n) { return fract(sin(n * 127.1 + vState.w * 311.7) * 43758.5453); }

  // Anti-aliased line of half-width w around 0, fading out once it is sub-pixel.
  float line(float d, float w, float px) {
    return (1.0 - smoothstep(w, w + px, abs(d))) * clamp(w * 3.0 / px, 0.0, 1.0);
  }

  void main() {
    float wake = vState.y;
    float lock = vState.z;
    float across = cos(vUv.y * 6.28318530718); // +1 outer edge, -1 inner edge
    float pxAcross = fwidth(across) + 1e-4;

    // Lit edges. They stop just short of the silhouette, which stays dark so that it
    // looks smooth without multisampling.
    float side = abs(across);
    float edge = smoothstep(0.70, 0.84, side) * (1.0 - smoothstep(0.90, 0.985, side));

    // Dial ticks on the outer half; every fifth one is longer.
    float dial = vUv.x * vDial.x + vDial.y;
    float pxDial = fwidth(vUv.x * vDial.x) + 1e-4;
    float cell = floor(dial + 0.5);
    float major = 1.0 - step(0.5, mod(cell, 5.0));
    float reach = mix(0.35, 0.02, major);
    float ticks = line(fract(dial + 0.5) - 0.5, 0.07 + 0.05 * major, pxDial)
      * step(reach, across) * step(across, 0.66);

    // Circuit traces on the inner half: each segment picks a lane, joined by risers.
    float circuit = 0.0;
    if (uDetail > 0.5) {
      float run = vUv.x * 42.0 + vDial.y * 0.25;
      float pxRun = fwidth(vUv.x * 42.0) + 1e-4;
      // Wrap so the pattern joins up where the ring closes.
      float seg = mod(floor(run), 42.0);
      float nextSeg = mod(seg + 1.0, 42.0);
      float laneA = -0.18 - 0.17 * floor(hash(seg) * 3.0);
      float laneB = -0.18 - 0.17 * floor(hash(nextSeg) * 3.0);
      float on = step(0.22, hash(seg + 77.0));
      circuit = line(across - laneA, 0.03, pxAcross) * on;
      float between = step(min(laneA, laneB), across) * step(across, max(laneA, laneB));
      circuit = max(circuit, line(fract(run) - 0.97, 0.025, pxRun) * between * on);
    }

    // Comet-like trail that follows the moving head around the band.
    float trail = pow(fract(vUv.x - vDial.w), 7.0) * max(vDial.z, 0.0);

    // A negative strength means a gauge instead: lit up to -z of the way round.
    float filled = step(fract(vUv.x + 0.25), -vDial.z) * step(vDial.z, -0.001);

    float glow = edge * (0.12 + 1.10 * wake)
      + ticks * (0.05 + 0.85 * wake)
      + circuit * (0.05 + 0.35 * wake)
      + trail * (1.6 * wake)
      + vRim * vRim * 0.12 * wake;
    glow = max(glow, filled * step(side, 0.9) * 0.85);
    glow *= 1.0 + lock * 1.4;

    // Capping at 1 keeps lime from clipping to yellow.
    vec3 color = uBody * (0.6 + 0.5 * vRim) + vTint * min(glow, 1.0);
    float fog = 1.0 - exp(-pow(max(vDepth - 5.0, 0.0) * 0.085, 2.0));
    gl_FragColor = vec4(mix(color, uFog, fog), 1.0);
    #include <colorspace_fragment>
  }
`;

export function createRingMaterial() {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    toneMapped: false,
    uniforms: {
      uBody: { value: OBSIDIAN_CARD.clone() },
      uFog: { value: OBSIDIAN.clone() },
      uDetail: { value: 1 },
    },
  });
}
