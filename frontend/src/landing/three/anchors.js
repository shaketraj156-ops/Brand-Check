import { Vector3 } from 'three';
import {
  AUDIT_EVENTS,
  CAPABILITIES,
  CATEGORIES,
  FINDINGS,
  LAYERS,
} from '../storyData';

/** World-space points that DOM labels and reticle rings follow, each with a visibility. */
export function createAnchors() {
  const names = [
    ...FINDINGS.flatMap(({ id }) => [
      id,
      `tag-${id}`,
      `from-${id}`,
      `to-${id}`,
    ]),
    ...LAYERS.map(({ id }) => `layer-${id}`),
    ...CAPABILITIES.map((_name, i) => `cap-${i}`),
    ...CATEGORIES.map((_name, i) => `hub-${i}`),
    ...AUDIT_EVENTS.map((_name, i) => `event-${i}`),
  ];
  return Object.fromEntries(
    names.map((name) => [name, Object.assign(new Vector3(), { visibility: 0 })])
  );
}
