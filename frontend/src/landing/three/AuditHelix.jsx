import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CatmullRomCurve3, MeshBasicMaterial, TubeGeometry } from 'three';
import { ramp, story } from '../storyState';
import { helixPoint } from './layout';
import { LIME } from './palette';

function createStrand() {
  const points = Array.from({ length: 53 }, (_, i) => helixPoint(i / 4 - 2));
  return {
    geometry: new TubeGeometry(new CatmullRomCurve3(points), 260, 0.014, 4),
    material: new MeshBasicMaterial({
      color: LIME,
      transparent: true,
      toneMapped: false,
    }),
  };
}

/** The thread that the ten audit stations hang on; the camera flies down its middle. */
export default function AuditHelix() {
  const meshRef = useRef(null);
  const strand = useMemo(createStrand, []);

  useEffect(
    () => () => {
      strand.geometry.dispose();
      strand.material.dispose();
    },
    [strand]
  );

  useFrame(() => {
    const s = story.time;
    const shown = ramp(s, 5.72, 5.95) * (1 - ramp(s, 6.64, 6.8));
    meshRef.current.visible = shown > 0.001;
    strand.material.opacity = shown * 0.6;
  });

  return (
    <mesh
      ref={meshRef}
      geometry={strand.geometry}
      material={strand.material}
      frustumCulled={false}
    />
  );
}
