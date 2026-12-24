"use client";

import { alpha, getPercentileColor } from "@/lib/utils";

interface PercentileBarProps {
  label: string;
  /** The stat behind the percentile, shown beside the label. */
  detail?: string;
  value: number;
}

export default function PercentileBar({
  label,
  detail,
  value,
}: PercentileBarProps) {
  const color = getPercentileColor(value);
  const tier =
    value >= 90
      ? "ELITE"
      : value >= 75
      ? "GREAT"
      : value >= 60
      ? "GOOD"
      : value >= 40
      ? "AVG"
      : "BELOW";

  return (
    <div className="space-y-1">
      <div className="flex justify-between items-center">
        <span
          className="text-xs uppercase tracking-wider"
          style={{
            color: "var(--text2)",
            fontFamily: "var(--font-barlow, sans-serif)",
            fontSize: "11px",
            letterSpacing: "0.08em",
          }}
        >
          {label}
          {detail && <span className="ml-2 normal-case tracking-normal font-semibold" style={{ color: "var(--text)" }}>{detail}</span>}
        </span>
        <div className="flex items-center gap-1.5">
          <span
            className="text-xs font-bold"
            style={{
              color,
              fontFamily: "var(--font-space-mono, monospace)",
              fontSize: "11px",
            }}
          >
            {value}
          </span>
          <span
            className="text-[11px] px-1 py-0.5 rounded"
            style={{
              color,
              background: alpha(color, 8),
              fontFamily: "var(--font-orbitron, monospace)",
              letterSpacing: "0.05em",
            }}
          >
            {tier}
          </span>
        </div>
      </div>
      <div
        className="relative h-1.5 rounded-full overflow-hidden"
        style={{ background: "var(--track-bg)" }}
      >
        <div
          className="h-full rounded-full transition-[width] duration-500"
          style={{
            width: `${value}%`,
            background: color,
          }}
        />
      </div>
    </div>
  );
}
