import { Shape, ShapeGeometry, Vector3 } from 'three';

/**
 * Where each scene sits in the one continuous world. The camera travels down -z:
 * document (origin) -> tunnel -> source graph -> authorization -> helix -> badge.
 */
export const TUNNEL = { start: -5, spacing: 2.2, radius: 1.75 };
export const GRAPH_Z = -36;
export const APPROVAL_Z = -50;
export const HELIX = { start: -60, spacing: 2.2, radius: 1.95, twist: 0.9 };
export const BADGE_Z = -92;

/** Ring of the human decision (index 7) and its place at the end of the audit trail. */
export const HUMAN_RING = 7;
export const EVENT_SLOTS = [0, 1, 2, 3, 4, 5, 6, 9, 7, 8];

export const tunnelZ = (i) => TUNNEL.start - i * TUNNEL.spacing;

export function helixPoint(k, out = new Vector3()) {
  const angle = k * HELIX.twist + 0.6;
  return out.set(
    Math.cos(angle) * HELIX.radius,
    Math.sin(angle) * HELIX.radius,
    HELIX.start - k * HELIX.spacing
  );
}

/** Flat check mark shared by the approval seal and the badge. */
export function createCheckGeometry() {
  const points = [
    [-0.5, 0.0],
    [-0.15, -0.35],
    [0.55, 0.35],
    [0.42, 0.48],
    [-0.15, -0.09],
    [-0.37, 0.13],
  ];
  const shape = new Shape();
  points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  return new ShapeGeometry(shape);
}
