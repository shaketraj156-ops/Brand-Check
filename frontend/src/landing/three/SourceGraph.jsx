import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BufferGeometry,
  CatmullRomCurve3,
  Float32BufferAttribute,
  IcosahedronGeometry,
  LineBasicMaterial,
  Matrix4,
  MeshBasicMaterial,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import { CATEGORIES } from '../storyData';
import { ramp, story } from '../storyState';
import { GRAPH_Z } from './layout';
import { CORAL, LIME } from './palette';

const LEAVES_PER_HUB = 4;
/** "Banned terms" holds the rule that the word "cheap" breaks. */
const SOURCE_HUB = 3;

/** Hub positions, right of the flagged phrases, in graph space. */
const HUBS = [
  [-0.05, 1.75, -0.6],
  [0.75, 1.95, -1.3],
  [1.5, 1.45, -0.7],
  [0.75, 0.72, 0.5],
  [1.75, 0.35, -1.1],
  [0.1, -0.3, -1.3],
  [1.45, -0.7, 0.1],
  [-0.1, -1.85, -0.7],
  [0.95, -1.75, -1.2],
].map((point) => new Vector3(...point));

const PHRASES = {
  a: new Vector3(-1.45, 1.05, 1.4),
  b: new Vector3(-1.45, -0.95, 1.4),
};
/** Where the unsupported claim ends: an open ring with nothing in it. */
const OPEN_END = new Vector3(0.45, -1.05, 0.7);

const hash = (n) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

function createGraph() {
  const leaves = HUBS.flatMap((hub, h) =>
    Array.from({ length: LEAVES_PER_HUB }, (_, i) => {
      const n = h * LEAVES_PER_HUB + i + 1;
      const angle = (i / LEAVES_PER_HUB) * Math.PI * 2 + hash(n);
      const reach = 0.3 + hash(n + 50) * 0.2;
      return new Vector3(
        hub.x + Math.cos(angle) * reach,
        hub.y + Math.sin(angle) * reach,
        hub.z + (hash(n + 99) - 0.5) * 0.7
      );
    })
  );

  const segments = leaves.flatMap((leaf, i) => [
    HUBS[Math.floor(i / LEAVES_PER_HUB)],
    leaf,
  ]);
  HUBS.forEach((hub, h) => segments.push(hub, HUBS[(h + 1) % HUBS.length]));
  const web = new BufferGeometry();
  web.setAttribute(
    'position',
    new Float32BufferAttribute(
      segments.flatMap((point) => point.toArray()),
      3
    )
  );

  const curveTo = (from, to) =>
    new CatmullRomCurve3([
      from,
      new Vector3((from.x + to.x) / 2, (from.y + to.y) / 2 + 0.2, 1.6),
      to,
    ]);
  const curves = [
    curveTo(PHRASES.a, HUBS[SOURCE_HUB]),
    curveTo(PHRASES.b, OPEN_END),
  ];

  const basic = (color) =>
    new MeshBasicMaterial({ color, toneMapped: false, transparent: true });
  return {
    leaves,
    curves,
    web,
    ball: new IcosahedronGeometry(1, 1),
    tubes: curves.map((curve) => new TubeGeometry(curve, 48, 0.011, 4)),
    ring: new TorusGeometry(0.15, 0.012, 6, 32),
    webMaterial: new LineBasicMaterial({
      color: LIME,
      transparent: true,
      toneMapped: false,
    }),
    lime: basic(LIME.clone().multiplyScalar(0.75)),
    dim: basic(LIME),
    coral: basic(CORAL),
  };
}

/** Approved-source network. One finding reaches its rule; the other has nowhere to land. */
export default function SourceGraph({ anchors }) {
  const groupRef = useRef(null);
  const hubRef = useRef(null);
  const leafRef = useRef(null);
  const pulseRefs = useRef([]);
  const graph = useMemo(createGraph, []);

  useEffect(() => {
    const matrix = new Matrix4();
    HUBS.forEach((hub, i) => {
      const size = i === SOURCE_HUB ? 0.12 : 0.075;
      matrix.makeScale(size, size, size).setPosition(hub);
      hubRef.current.setMatrixAt(i, matrix);
    });
    graph.leaves.forEach((leaf, i) => {
      matrix.makeScale(0.032, 0.032, 0.032).setPosition(leaf);
      leafRef.current.setMatrixAt(i, matrix);
    });
    hubRef.current.instanceMatrix.needsUpdate = true;
    leafRef.current.instanceMatrix.needsUpdate = true;
    return () => {
      const { web, ball, tubes, ring, webMaterial, lime, dim, coral } = graph;
      [web, ball, ring, webMaterial, lime, dim, coral, ...tubes].forEach(
        (resource) => resource.dispose()
      );
    };
  }, [graph]);

  useFrame(() => {
    const s = story.time;
    const shown = ramp(s, 3.74, 4.02) * (1 - ramp(s, 4.68, 4.82));
    const group = groupRef.current;
    group.visible = shown > 0.001;
    const labels = ramp(s, 3.96, 4.06) * (1 - ramp(s, 4.62, 4.72));
    const drawn = ramp(s, 4.02, 4.3);

    const place = (name, point, visibility) => {
      const anchor = anchors[name];
      anchor.copy(point).z += GRAPH_Z;
      anchor.visibility = visibility;
    };
    HUBS.forEach((hub, i) => {
      place(`hub-${i}`, hub, labels * (i === SOURCE_HUB ? 0 : 0.85));
    });
    place('from-a', PHRASES.a, labels);
    place('from-b', PHRASES.b, labels);
    const landed = labels * ramp(s, 4.24, 4.34);
    place('to-a', HUBS[SOURCE_HUB], landed);
    place('to-b', OPEN_END, landed);
    if (!group.visible) return;

    graph.webMaterial.opacity = shown * 0.28;
    graph.lime.opacity = shown;
    graph.dim.opacity = shown * 0.55;
    graph.coral.opacity = shown;

    graph.curves.forEach((curve, i) => {
      const { index } = graph.tubes[i];
      const perSegment = 24;
      const count = Math.floor((index.count / perSegment) * drawn) * perSegment;
      graph.tubes[i].setDrawRange(0, count);

      // One signal every two seconds, travelling from the phrase to where it ends.
      const pulse = pulseRefs.current[i];
      const t = (story.clock * 0.5 + i * 0.5) % 1;
      pulse.visible = drawn > 0.99;
      curve.getPoint(t, pulse.position);
      pulse.scale.setScalar(0.05 * Math.sin(Math.PI * Math.min(1, t * 1.05)));
    });
  }, -0.4);

  return (
    <group ref={groupRef} position-z={GRAPH_Z}>
      <instancedMesh
        ref={hubRef}
        args={[graph.ball, graph.lime, CATEGORIES.length]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={leafRef}
        args={[graph.ball, graph.dim, graph.leaves.length]}
        frustumCulled={false}
      />
      <lineSegments geometry={graph.web} material={graph.webMaterial} />
      {Object.values(PHRASES).map((point, i) => (
        <mesh
          key={i}
          geometry={graph.ball}
          material={graph.coral}
          position={point}
          scale={0.08}
        />
      ))}
      {graph.tubes.map((tube, i) => (
        <mesh key={i} geometry={tube} material={graph.coral} />
      ))}
      {graph.tubes.map((_tube, i) => (
        <mesh
          key={i}
          ref={(mesh) => {
            pulseRefs.current[i] = mesh;
          }}
          geometry={graph.ball}
          material={graph.lime}
        />
      ))}
      <mesh geometry={graph.ring} material={graph.coral} position={OPEN_END} />
    </group>
  );
}
