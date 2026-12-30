import { Euler, Quaternion, Vector3 } from 'three';
import { mix, ramp, story } from '../storyState';
import {
  APPROVAL_Z,
  BADGE_Z,
  EVENT_SLOTS,
  GRAPH_Z,
  helixPoint,
  HUMAN_RING,
  TUNNEL,
  tunnelZ,
} from './layout';
import { CORAL, LIME } from './palette';

const TICKS = [90, 60, 120, 75, 100, 80, 110, 60, 140, 95];
const RADIANS = Math.PI / 180;

/** Fixed character of each ring. Index matches CAPABILITIES. */
export const RING_SPECS = TICKS.map((ticks, i) => ({
  index: i,
  ticks,
  tint: i === 4 || i === HUMAN_RING ? CORAL : LIME,
  speed: (i % 2 ? -1 : 1) * (0.1 + ((i * 7) % 10) * 0.018),
  tiltX: ((i * 137.5) % 180) * RADIANS,
  tiltY: ((i * 222.5) % 180) * RADIANS,
  seed: 0.13 + i * 0.37,
  /** Place among the nine rings that surround the approval seal. */
  rank: i > HUMAN_RING ? i - 1 : i,
}));

/** Lite devices keep the two reticle rings and the human-decision ring. */
export const LITE_RINGS = [0, 2, 4, HUMAN_RING, 9];

/** Rings that tighten into reticles, and the document anchor each one targets. */
const RETICLES = { 4: 'a', 2: 'b' };

const euler = new Euler();
const quat = new Quaternion();
const pos = new Vector3();

/**
 * Writes ring `spec` at story time `s` into `out`. Each formation is blended over the one
 * before it, and everything derives from scroll, clock and the human decision, so
 * scrolling backwards replays the story in reverse.
 */
export function sampleRing(spec, s, clock, awake, cameraZ, anchors, out) {
  const i = spec.index;
  const human = i === HUMAN_RING;
  const turn = clock * spec.speed;
  const sway = Math.sin(clock * 0.3 + i) * 0.05;

  const blend = (amount, radius, wake, lock) => {
    out.position.lerp(pos, amount);
    out.quaternion.slerp(quat, amount);
    out.radius = mix(out.radius, radius, amount);
    out.wake = mix(out.wake, wake, amount);
    out.lock = mix(out.lock, lock, amount);
  };
  const tilt = (x, y, z) => quat.setFromEuler(euler.set(x, y, z));

  // Dormant gyroscope
  out.quaternion.setFromEuler(
    euler.set(spec.tiltX + turn * 0.8, spec.tiltY + turn * 0.6, 0)
  );
  out.position.set(0, 0, 0);
  out.radius = 0.95 + i * 0.075;
  out.wake = mix(0.06, 0.6, awake);
  out.lock = 0;
  out.fill = 0;

  // Orbit around the document, unfolding one ring after another
  const orbit = ramp(s, 0.22 + i * 0.035, 0.6 + i * 0.035);
  if (orbit > 0) {
    pos.set(0, 0, 0);
    tilt(1.36 + Math.sin(i * 1.9) * 0.13 + sway, Math.cos(i * 2.3) * 0.2, turn);
    blend(orbit, 2.1 + i * 0.17, 0.42, 0);
  }

  // Target lock: two rings become reticles, the rest fall back behind the sheet
  const aim = ramp(s, 2.08 + i * 0.012, 2.42 + i * 0.012);
  if (aim > 0) {
    const anchor = anchors[RETICLES[i]];
    if (anchor) {
      pos.copy(anchor);
      pos.z += 0.12;
      tilt(0, 0, turn);
      blend(aim, i === 4 ? 0.36 : 0.62, 1, 1);
    } else {
      pos.set(0, 0, -2.2 - i * 0.18);
      tilt(Math.sin(i) * 0.1, Math.cos(i) * 0.1, turn);
      blend(aim, 2.3 + i * 0.16, 0.06, 0);
    }
  }

  // Tunnel: lined up like a gateway, each lighting as the camera reaches it
  const line = ramp(s, 2.86, 3.08);
  if (line > 0) {
    const lit = 1 - ramp(cameraZ - tunnelZ(i), 4.6, 6.6);
    pos.set(0, 0, tunnelZ(i));
    tilt(0, 0, turn);
    blend(line, TUNNEL.radius, mix(0.14, 1, lit), lit);
  }

  // Source graph: a quiet backdrop well behind the network
  const halo = ramp(s, 3.84, 4.12);
  if (halo > 0) {
    pos.set(0, 0, GRAPH_Z - 3.5);
    tilt(sway, sway, turn);
    blend(halo, 1.4 + i * 0.32, 0.03, 0);
  }

  // Authorization: nine rings wait, the human ring stays open until someone decides
  const wait = ramp(s, 4.68, 4.98);
  if (wait > 0) {
    const auth = ramp(story.auth, 0.35, 0.85);
    const loose = 1 - auth;
    pos.set(0, 0, APPROVAL_Z);
    if (human) {
      tilt((0.42 + sway * 2) * loose, (-0.5 + sway * 2) * loose, 0);
      blend(wait, 2.2, mix(0.5, 1, auth), auth);
      out.fill = wait * mix(story.hold, 1, auth);
    } else {
      tilt(
        Math.sin(spec.tiltX + turn) * 0.75 * loose,
        Math.cos(spec.tiltY + turn) * 0.75 * loose,
        turn
      );
      blend(wait, 1 + spec.rank * 0.115, mix(0.26, 0.8, auth), auth);
    }
  }

  // Audit trail: rings shrink into stations strung along the helix
  const trail = ramp(s, 5.64 + i * 0.008, 5.88 + i * 0.008);
  const decided = human ? story.auth : 1;
  if (trail > 0) {
    helixPoint(EVENT_SLOTS[i], pos);
    tilt(0, 0, turn);
    blend(trail, 0.3, mix(0.06, 0.95, decided), 0);
    out.fill *= 1 - trail;
  }

  // Badge: everything condenses. Without a decision the human ring still hangs open.
  const badge = ramp(s, 6.6 + i * 0.008, 6.76 + i * 0.008);
  if (badge > 0) {
    const loose = human ? 1 - story.auth : 0;
    pos.set(0, 0, BADGE_Z);
    tilt((0.6 + sway) * loose, (0.7 + sway) * loose, turn);
    blend(
      badge,
      human ? 2.25 : 1.05 + spec.rank * 0.115,
      mix(0.3, 0.9, story.auth),
      story.auth
    );
  }

  writeLabels(i, s, cameraZ, decided, anchors, out);
  return out;
}

/** Labels ride on their ring in the tunnel and at their station on the helix. */
function writeLabels(i, s, cameraZ, decided, anchors, out) {
  const cap = anchors[`cap-${i}`];
  const ahead = cameraZ - tunnelZ(i);
  cap.set(0, TUNNEL.radius * 0.7, tunnelZ(i));
  cap.visibility =
    ramp(s, 3.02, 3.1) *
    (1 - ramp(s, 3.8, 3.88)) *
    ramp(ahead, 4.2, 4.7) *
    (1 - ramp(ahead, 6, 7));

  const slot = EVENT_SLOTS[i];
  const event = anchors[`event-${slot}`];
  event.copy(out.position);
  event.y -= 0.42;
  const distance = cameraZ - event.z;
  event.visibility =
    ramp(s, 5.88, 6) *
    (1 - ramp(s, 6.58, 6.64)) *
    ramp(distance, 5.2, 6) *
    (1 - ramp(distance, 9, 10.5)) *
    decided;
}

export const createSample = () => ({
  position: new Vector3(),
  quaternion: new Quaternion(),
  radius: 1,
  wake: 0,
  lock: 0,
  fill: 0,
});
