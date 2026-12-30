const RINGS = Array.from({ length: 10 }, (_, i) => ({
  rx: 92 + i * 9,
  ry: 30 + ((i * 37) % 60),
  angle: (i * 137.5) % 180,
  coral: i === 4 || i === 7,
}));

/** Still illustration of the ten rings, used wherever the 3D story is not shown. */
export default function RingFigure({ className }) {
  return (
    <svg viewBox="-200 -200 400 400" className={className} aria-hidden="true">
      {RINGS.map((ring, i) => (
        <g
          key={i}
          transform={`rotate(${ring.angle})`}
          fill="none"
          stroke={ring.coral ? '#f07153' : '#d4ff32'}
        >
          <ellipse
            rx={ring.rx}
            ry={ring.ry}
            strokeWidth="6"
            strokeOpacity="0.1"
          />
          <ellipse
            rx={ring.rx}
            ry={ring.ry}
            strokeWidth="1.4"
            strokeOpacity="0.85"
          />
          <ellipse
            rx={ring.rx - 5}
            ry={ring.ry - 5}
            strokeWidth="3"
            strokeOpacity="0.35"
            strokeDasharray="1 6"
          />
        </g>
      ))}
    </svg>
  );
}
