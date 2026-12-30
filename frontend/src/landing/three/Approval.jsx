import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CylinderGeometry, MeshBasicMaterial } from 'three';
import { mix, ramp, story } from '../storyState';
import { APPROVAL_Z, BADGE_Z, createCheckGeometry } from './layout';
import { CORAL, LIME, OBSIDIAN } from './palette';

function createParts() {
  const basic = (color) => new MeshBasicMaterial({ color, toneMapped: false });
  return {
    disc: new CylinderGeometry(0.78, 0.84, 0.16, 56).rotateX(Math.PI / 2),
    check: createCheckGeometry(),
    // Large bright areas are toned down a little so bloom does not shift their hue.
    face: basic(CORAL.clone().multiplyScalar(0.85)),
    side: basic(CORAL.clone().multiplyScalar(0.45)),
    ink: basic(OBSIDIAN),
    lime: basic(LIME.clone().multiplyScalar(0.72)),
  };
}

/**
 * The coral seal that comes down when a person authorizes, and the lime check mark at the
 * end. Neither exists until that decision has been made.
 */
export default function Approval() {
  const sealRef = useRef(null);
  const badgeRef = useRef(null);
  const parts = useMemo(createParts, []);
  const sides = useMemo(() => [parts.side, parts.face, parts.face], [parts]);

  useEffect(
    () => () => Object.values(parts).forEach((resource) => resource.dispose()),
    [parts]
  );

  useFrame(() => {
    const s = story.time;
    // Accelerate towards the page, land, then settle back slightly.
    const press = Math.min(1, story.auth / 0.45) ** 3;
    const settle = Math.sin(Math.PI * ramp(story.auth, 0.45, 1)) * 0.06;
    const here = ramp(s, 4.8, 5) * (1 - ramp(s, 5.56, 5.7));
    const seal = sealRef.current;
    seal.visible = story.auth > 0.001 && here > 0.001;
    seal.position.z = APPROVAL_Z + mix(3.2, 0.05, press);
    seal.scale.setScalar(
      here * mix(1.35, 1, press) * (1 - settle) * ramp(story.auth, 0, 0.12)
    );

    const badge = ramp(s, 6.8, 7) * ramp(story.auth, 0.4, 1);
    badgeRef.current.visible = badge > 0.001;
    badgeRef.current.scale.setScalar(1.25 * badge);
  });

  return (
    <>
      <group ref={sealRef}>
        <mesh geometry={parts.disc} material={sides} />
        <mesh geometry={parts.check} material={parts.ink} position-z={0.09} />
      </group>
      <mesh
        ref={badgeRef}
        geometry={parts.check}
        material={parts.lime}
        position={[-0.03, -0.08, BADGE_Z]}
      />
    </>
  );
}
