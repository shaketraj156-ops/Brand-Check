import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  CatmullRomCurve3,
  MeshBasicMaterial,
  PlaneGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import { LAYERS } from '../storyData';
import { damp, mix, ramp, story } from '../storyState';
import { createLayerMaterial, PHRASES, SHEET } from './layerMaterial';
import { CORAL, LIME } from './palette';

const TUBE_SIDES = 4;

/** A line that leaves a flagged phrase and heads for the scenes that follow. */
function createDataLine([x, y], bend) {
  const curve = new CatmullRomCurve3([
    new Vector3(x, y, 0),
    new Vector3(x + bend * 0.6, y + 0.25, 0.9),
    new Vector3(x + bend * 1.5, y * 0.4, 0.2),
    new Vector3(bend * 2.4, 0.2, -3.5),
    new Vector3(bend * 0.8, 0, -9),
  ]);
  return new TubeGeometry(curve, 72, 0.007, TUBE_SIDES);
}

const createParts = () => ({
  plane: new PlaneGeometry(SHEET.width, SHEET.height),
  layers: LAYERS.map((_layer, i) => createLayerMaterial(i)),
  lines: [createDataLine(PHRASES.a, -1), createDataLine(PHRASES.b, 1)],
  lineMaterials: [CORAL, LIME].map(
    (color) =>
      new MeshBasicMaterial({ color, toneMapped: false, transparent: true })
  ),
});

/** The draft: four translucent layers that explode, reassemble and get scanned. */
export default function DocumentModel({ anchors }) {
  const groupRef = useRef(null);
  const layerRefs = useRef([]);
  const parts = useMemo(createParts, []);

  useEffect(
    () => () => {
      const owned = [
        parts.plane,
        ...parts.layers,
        ...parts.lines,
        ...parts.lineMaterials,
      ];
      owned.forEach((resource) => resource.dispose());
    },
    [parts]
  );

  // Runs before the rings, which follow the anchors written here.
  useFrame((_state, delta) => {
    const group = groupRef.current;
    if (!group) return;
    const s = story.time;
    const appear = ramp(s, 0.55, 0.95);
    const explode = ramp(s, 0.95, 1.3) * (1 - ramp(s, 1.55, 1.9));
    const flat = ramp(s, 1.85, 2.15);

    story.drag = damp(story.drag, story.dragTarget, 7, Math.min(delta, 0.05));
    // The camera flies through the sheet on its way into the ring tunnel.
    const leave = 1 - ramp(s, 2.95, 3.08);
    group.visible = appear > 0.001 && leave > 0.001;
    group.rotation.y = mix(-0.35 - explode * 0.45 + story.drag, 0, flat);
    group.rotation.x = mix(0.08 + explode * 0.16, 0, flat);
    group.position.y = Math.sin(story.clock * 0.7) * 0.05 * (1 - flat);
    group.scale.setScalar(mix(0.75, 1, appear));
    group.updateMatrixWorld();

    parts.layers.forEach((material, i) => {
      const z = (1.5 - i) * mix(0.02, 0.78, explode);
      if (layerRefs.current[i]) layerRefs.current[i].position.z = z;

      // Only the text layer stays for target lock, redrawn as a wireframe sheet.
      const isText = i === 0;
      const { uniforms } = material;
      uniforms.uOpacity.value = appear * leave * (isText ? 1 : 1 - flat);
      uniforms.uWire.value = isText ? flat : 0;
      uniforms.uFlagged.value = isText ? flat : 0;
      uniforms.uBeam.value = mix(1.7, -1.75, ramp(s, 2.08, 2.42));

      const tag = anchors[`layer-${LAYERS[i].id}`];
      group.localToWorld(tag.set(SHEET.width / 2, SHEET.height / 2, z));
      tag.visibility = explode;
    });

    ['a', 'b'].forEach((key, i) => {
      group.localToWorld(anchors[key].set(PHRASES[key][0], PHRASES[key][1], 0));
      const tag = anchors[`tag-${key}`];
      tag.copy(anchors[key]).y += i === 0 ? 0.52 : -0.78;
      tag.visibility = ramp(s, 2.38, 2.5) * (1 - ramp(s, 2.88, 2.96));
      parts.lineMaterials[i].opacity = leave;
      const perSegment = TUBE_SIDES * 6;
      const segments = parts.lines[i].index.count / perSegment;
      const drawn = Math.floor(segments * ramp(s, 2.55, 2.98));
      parts.lines[i].setDrawRange(0, drawn * perSegment);
    });
  }, -1);

  return (
    <group ref={groupRef}>
      {parts.layers.map((material, i) => (
        <mesh
          key={LAYERS[i].id}
          ref={(mesh) => {
            layerRefs.current[i] = mesh;
          }}
          geometry={parts.plane}
          material={material}
        />
      ))}
      {parts.lines.map((geometry, i) => (
        <mesh
          key={i}
          geometry={geometry}
          material={parts.lineMaterials[i]}
          frustumCulled={false}
        />
      ))}
    </group>
  );
}
