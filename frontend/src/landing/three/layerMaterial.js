import { DoubleSide, ShaderMaterial } from 'three';
import { CORAL, LIME, OBSIDIAN_CARD } from './palette';

export const SHEET = { width: 2.3, height: 3.1 };

/** Centres of the two flagged phrases, in sheet space. */
export const PHRASES = { a: [-0.42, 0.62], b: [0.3, -0.42] };

const vertexShader = /* glsl */ `
  varying vec2 vPos;
  void main() {
    vPos = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// One shader draws all four layers; uKind picks the content. No textures.
const fragmentShader = /* glsl */ `
  uniform vec2 uSize;
  uniform vec3 uLime;
  uniform vec3 uCoral;
  uniform vec3 uGlass;
  uniform vec2 uFlagA;
  uniform vec2 uFlagB;
  uniform float uKind;
  uniform float uOpacity;
  uniform float uWire;
  uniform float uBeam;
  uniform float uFlagged;
  varying vec2 vPos;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  // Signed distance to a box, turned into a fill or an outline.
  float box(vec2 p, vec2 c, vec2 h) {
    vec2 d = abs(p - c) - h;
    return max(d.x, d.y);
  }
  float fill(float d) { return 1.0 - smoothstep(0.0, fwidth(d) + 1e-4, d); }
  float outline(float d, float w) { return fill(abs(d) - w); }

  // Bars standing in for lines of copy.
  float copy(vec2 p, float wire) {
    float rows = 13.0;
    float y = (p.y + 1.25) / 2.5 * rows;
    float row = floor(y);
    float len = mix(0.55, 0.95, hash(vec2(row, 3.0)));
    float x = (p.x + 0.92) / 1.84;
    float words = x * 7.0 + hash(vec2(row, 9.0));
    float gap = step(0.10, fract(words));
    float thick = row > rows - 2.0 ? 0.30 : 0.15;
    float d = abs(fract(y) - 0.5) - thick;
    float bar = mix(fill(d), fill(abs(d) - 0.035), wire);
    float inside = step(0.0, row) * step(row, rows - 1.0) * step(0.0, x) * step(x, len);
    return bar * gap * inside * (0.75 + 0.25 * hash(vec2(floor(words), row)));
  }

  void main() {
    vec2 p = vPos;
    vec2 h = uSize * 0.5;
    float border = outline(box(p, vec2(0.0), h - 0.012), 0.006);
    vec2 c = h - abs(p);
    float corner = step(min(c.x, c.y), 0.035) * step(max(c.x, c.y), 0.26);

    vec3 ink = vec3(0.0);
    float a = 0.0;

    if (uKind < 0.5) {
      float t = copy(p, uWire);
      ink += uLime * t * 0.42;
      a += t * 0.5;
    } else if (uKind < 1.5) {
      float boxA = box(p, uFlagA, vec2(0.30, 0.10));
      float boxB = box(p, uFlagB, vec2(0.52, 0.10));
      float m = fill(boxA) + fill(boxB) + fill(box(p, vec2(0.1, 1.05), vec2(0.6, 0.10)));
      float o = outline(boxA, 0.008) + outline(boxB, 0.008);
      ink += uCoral * (m * 0.35 + o * 1.3);
      a += m * 0.45 + o;
    } else if (uKind < 2.5) {
      for (int i = 0; i < 3; i++) {
        float fi = float(i);
        float y = 0.75 - fi * 0.75
          + sin(p.x * (3.2 + fi * 1.4) + fi * 2.0) * 0.18 * (1.0 - p.x * p.x * 0.6);
        float d = p.y - y;
        float w = (1.0 - smoothstep(0.008, 0.008 + fwidth(d) * 1.5, abs(d))) * step(abs(p.x), 0.92);
        ink += uLime * w * (1.15 - fi * 0.3);
        a += w;
      }
    } else {
      for (int i = 0; i < 3; i++) {
        float fi = float(i);
        float y = -0.55 - fi * 0.32;
        float tick = outline(box(p, vec2(-0.82, y), vec2(0.07)), 0.009);
        float bar = fill(box(p, vec2(0.08 - fi * 0.08, y), vec2(0.72 - fi * 0.08, 0.035)));
        ink += uLime * (tick * 1.15 + bar * 0.4);
        a += tick + bar * 0.5;
      }
    }

    // Flagged phrases on the sheet itself, revealed once the beam has passed them.
    float flagA = fill(box(p, uFlagA, vec2(0.24, 0.075))) * step(uBeam, uFlagA.y);
    float flagB = fill(box(p, uFlagB, vec2(0.48, 0.075))) * step(uBeam, uFlagB.y);
    float flagged = max(flagA, flagB) * uFlagged;
    ink = mix(ink, uCoral * 0.95, flagged);
    a = max(a, flagged);

    float d = p.y - uBeam;
    float beam = exp(-d * d * 900.0) + 0.16 * exp(-max(d, 0.0) * 5.0) * step(0.0, d);
    beam *= uFlagged * step(abs(uBeam), h.y);
    ink += uLime * beam * 1.3;
    a += beam;

    ink += uLime * (border * 0.4 + corner * 1.15);
    a += border * 0.7 + corner;
    float alpha = clamp(a + 0.30 * (1.0 - uWire * 0.4), 0.0, 1.0) * uOpacity;
    // Scale down rather than clip, so lime does not turn yellow.
    ink /= max(1.0, max(ink.r, max(ink.g, ink.b)));
    gl_FragColor = vec4(uGlass * 0.5 + ink, alpha);
    #include <colorspace_fragment>
  }
`;

export const createLayerMaterial = (kind) =>
  new ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    toneMapped: false,
    uniforms: {
      uSize: { value: [SHEET.width, SHEET.height] },
      uLime: { value: LIME.clone() },
      uCoral: { value: CORAL.clone() },
      uGlass: { value: OBSIDIAN_CARD.clone() },
      uFlagA: { value: PHRASES.a },
      uFlagB: { value: PHRASES.b },
      uKind: { value: kind },
      uOpacity: { value: 0 },
      uWire: { value: 0 },
      uBeam: { value: 10 },
      uFlagged: { value: 0 },
    },
  });
