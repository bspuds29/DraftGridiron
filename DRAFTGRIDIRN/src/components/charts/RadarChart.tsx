"use client";

interface RadarChartProps {
  metrics: { label: string; value: number }[];
  size?: number;
  color?: string;
}

export default function RadarChart({
  metrics,
  size = 200,
  color = "#00e5ff",
}: RadarChartProps) {
  const count = metrics.length;
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.38;
  const rings = [20, 40, 60, 80, 100];

  function getPoint(index: number, value: number) {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    const r = (value / 100) * radius;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  }

  function getAxisEnd(index: number) {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    return {
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle),
    };
  }

  function getLabelPos(index: number) {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    const r = radius + 18;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  }

  // Build ring polygons
  function getRingPoints(pct: number) {
    return Array.from({ length: count }, (_, i) => {
      const angle = (Math.PI * 2 * i) / count - Math.PI / 2;
      const r = (pct / 100) * radius;
      return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`;
    }).join(" ");
  }

  // Build data polygon
  const dataPoints = metrics
    .map((m, i) => {
      const p = getPoint(i, m.value);
      return `${p.x},${p.y}`;
    })
    .join(" ");

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <defs>
        <radialGradient id="radarFill" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0.05" />
        </radialGradient>
      </defs>

      {/* Background rings */}
      {rings.map((pct) => (
        <polygon
          key={pct}
          points={getRingPoints(pct)}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="1"
        />
      ))}

      {/* Axis lines */}
      {Array.from({ length: count }, (_, i) => {
        const end = getAxisEnd(i);
        return (
          <line
            key={i}
            x1={cx}
            y1={cy}
            x2={end.x}
            y2={end.y}
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="1"
          />
        );
      })}

      {/* Data polygon fill */}
      <polygon
        points={dataPoints}
        fill="url(#radarFill)"
        stroke="none"
      />

      {/* Data polygon stroke */}
      <polygon
        points={dataPoints}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinejoin="round"
        style={{ filter: `drop-shadow(0 0 4px ${color}80)` }}
      />

      {/* Data points */}
      {metrics.map((m, i) => {
        const p = getPoint(i, m.value);
        return (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r="3"
            fill={color}
            style={{ filter: `drop-shadow(0 0 4px ${color})` }}
          />
        );
      })}

      {/* Labels */}
      {metrics.map((m, i) => {
        const lp = getLabelPos(i);
        return (
          <text
            key={i}
            x={lp.x}
            y={lp.y}
            textAnchor="middle"
            dominantBaseline="middle"
            fill="rgba(143,163,191,0.9)"
            fontSize="8"
            fontFamily="var(--font-barlow, sans-serif)"
            style={{ letterSpacing: "0.05em", textTransform: "uppercase" }}
          >
            {m.label}
          </text>
        );
      })}
    </svg>
  );
}
