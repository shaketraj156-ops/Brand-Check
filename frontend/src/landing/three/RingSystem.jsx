import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  DynamicDrawUsage,
  InstancedBufferAttribute,
  Matrix4,
  TorusGeometry,
  Vector3,
} from 'three';
import { clamp01, ramp, story } from '../storyState';
import { createRingMaterial } from './ringMaterial';
import {
  createSample,
  LITE_RINGS,
  RING_SPECS,
  sampleRing,
} from './ringFormations';

const UNIT = new Vector3(1, 1, 1);
const PULSE_SECONDS = 0.6;
const PULSE_GAP_SECONDS = 1;

/** All rings in one draw call: a shared torus, a shared material, per-ring attributes. */
export default function RingSystem({ lite, detail, anchors }) {
  const meshRef = useRef(null);
  const specs = useMemo(
    () => (lite ? LITE_RINGS.map((i) => RING_SPECS[i]) : RING_SPECS),
    [lite]
  );
  const count = specs.length;
  const material = useMemo(createRingMaterial, []);

  const { geometry, state, dial } = useMemo(() => {
    const torus = detail
      ? new TorusGeometry(1, 0.03, 8, 160)
      : new TorusGeometry(1, 0.03, 6, 96);
    const dynamic = () =>
      new InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(
        DynamicDrawUsage
      );
    const tints = new Float32Array(
      specs.flatMap((spec) => spec.tint.toArray())
    );
    const stateAttribute = dynamic();
    const dialAttribute = dynamic();
    torus.setAttribute('aTint', new InstancedBufferAttribute(tints, 3));
    torus.setAttribute('aState', stateAttribute);
    torus.setAttribute('aDial', dialAttribute);
    return { geometry: torus, state: stateAttribute, dial: dialAttribute };
  }, [specs, count, detail]);

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => {
    material.uniforms.uDetail.value = detail ? 1 : 0;
  }, [material, detail]);

  const scratch = useMemo(
    () => ({
      sample: createSample(),
      matrix: new Matrix4(),
      locked: new Array(count).fill(false),
      pulseAt: new Array(count).fill(-10),
    }),
    [count]
  );

  // After the document and camera, before labels are placed.
  useFrame(({ camera }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const now = story.clock;
    const awake = ramp(now, 0.7, 2.1);
    const speed = clamp01(Math.abs(story.velocity) * 1.6);

    specs.forEach((spec, n) => {
      const ring = sampleRing(
        spec,
        story.time,
        now,
        awake,
        camera.position.z,
        anchors,
        scratch.sample
      );
      mesh.setMatrixAt(
        n,
        scratch.matrix.compose(ring.position, ring.quaternion, UNIT)
      );

      // One soft swell when a ring locks. The gap keeps scrubbing back and forth calm.
      const locked = ring.lock > 0.97;
      if (
        locked &&
        !scratch.locked[n] &&
        now - scratch.pulseAt[n] > PULSE_GAP_SECONDS
      ) {
        scratch.pulseAt[n] = now;
      }
      scratch.locked[n] = locked;
      const age = (now - scratch.pulseAt[n]) / PULSE_SECONDS;
      // Outside 0..1 this curve grows without limit, so a stray age must not reach it.
      const pulse =
        age > 0 && age < 1 ? Math.sin(Math.PI * age) * (1 - age) : 0;

      state.setXYZW(n, ring.radius, ring.wake, pulse, spec.seed);
      const trail =
        ring.fill > 0 ? -ring.fill : (0.35 + 0.65 * speed) * (1 - ring.lock);
      dial.setXYZW(
        n,
        spec.ticks,
        now * spec.speed * 3,
        trail,
        (now * spec.speed * 0.8) % 1
      );
    });

    mesh.instanceMatrix.needsUpdate = true;
    state.needsUpdate = true;
    dial.needsUpdate = true;
  }, -0.5);

  return (
    <instancedMesh
      key={`${count}-${detail}`}
      ref={meshRef}
      args={[geometry, material, count]}
      frustumCulled={false}
    />
  );
}
