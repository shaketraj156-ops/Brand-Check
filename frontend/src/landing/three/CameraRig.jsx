import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3 } from 'three';
import { CAPABILITIES } from '../storyData';
import { authStore, clamp01, damp, stepStore, story } from '../storyState';
import { sampleCamera } from './cameraTrack';
import { placeAbove } from './labelSpacing';
import { tunnelZ } from './layout';

/** A tunnel ring counts as reached when the camera is this close. */
const REACH = 5.6;
const SEAL_SECONDS = 0.9;

function countReached(cameraZ) {
  let reached = 0;
  while (reached < CAPABILITIES.length && cameraZ - tunnelZ(reached) < REACH) {
    reached += 1;
  }
  return reached;
}

/** Advances story time, flies the camera along its track and pins DOM labels to anchors. */
export default function CameraRig({ veilRef, anchors }) {
  const look = useMemo(() => new Vector3(), []);
  const scratch = useMemo(() => new Vector3(), []);
  const veil = useRef(0);
  const labelSizes = useRef(new WeakMap());

  // A new canvas boots from the start.
  useEffect(() => {
    story.clock = 0;
  }, []);

  useFrame(({ camera, size, pointer }, delta) => {
    const dt = Math.max(1e-4, Math.min(delta, 0.05));
    story.clock += Math.min(delta, 0.25);

    // A jump link can cross the whole story at once. Hide the scene while that happens
    // instead of flying through it at speed.
    const jumping = Math.abs(story.target - story.time) > 0.6;
    const before = story.time;
    story.time = jumping
      ? story.target
      : damp(story.time, story.target, 6.5, dt);
    story.velocity = jumping
      ? 0
      : damp(story.velocity, (story.time - before) / dt, 8, dt);
    const nextVeil = jumping ? 1 : Math.max(0, veil.current - dt / 0.6);
    if (nextVeil !== veil.current && veilRef.current) {
      veil.current = nextVeil;
      veilRef.current.style.opacity = String(nextVeil);
    }

    const direction = authStore.get() ? 1 : -2;
    story.auth = clamp01(story.auth + (direction * dt) / SEAL_SECONDS);

    const fit = sampleCamera(story.time, camera.position, look);
    stepStore.set(countReached(camera.position.z));

    // Leave room for the copy: the subject sits right of centre on wide screens. On tall
    // ones it sits in the upper part of the view and needs more distance.
    const wide = size.width >= 1024;
    if (!wide) {
      scratch
        .copy(camera.position)
        .sub(look)
        .multiplyScalar(0.45 * fit);
      camera.position.add(scratch);
    }
    camera.position.x += pointer.x * 0.12;
    camera.position.y += pointer.y * 0.08;
    camera.lookAt(look);
    camera.setViewOffset(
      size.width,
      size.height,
      wide ? -size.width * 0.21 : 0,
      wide ? 0 : size.height * 0.2,
      size.width,
      size.height
    );
    camera.updateMatrixWorld();
  }, -2);

  // Label text never changes, so each one is measured once.
  const measure = (element) => {
    let box = labelSizes.current.get(element);
    if (!box) {
      const { offsetWidth, offsetHeight } = element.firstElementChild;
      box = { width: offsetWidth, height: offsetHeight };
      labelSizes.current.set(element, box);
    }
    return box;
  };

  useFrame(({ camera, size }) => {
    const placedLayers = [];
    story.tags.forEach((element, name) => {
      const anchor = anchors[name];
      if (!anchor) return;
      const shown = anchor.visibility > 0.01 && anchor.z < camera.position.z;
      const opacity = shown ? anchor.visibility.toFixed(2) : '0';
      if (element.style.opacity !== opacity) element.style.opacity = opacity;
      if (!shown) return;
      scratch.copy(anchor).project(camera);
      const x = (scratch.x * 0.5 + 0.5) * size.width;
      let y = (-scratch.y * 0.5 + 0.5) * size.height;
      // The layer corners bunch up when the model is turned, front layer lowest.
      if (name.startsWith('layer-')) {
        const { width, height } = measure(element);
        y = placeAbove(placedLayers, x, y, width, height);
      }
      element.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    });
  });

  return null;
}
