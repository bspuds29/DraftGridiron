"use client";

import { getPercentileColor } from "@/lib/utils";

interface PercentileBarProps {
  label: string;
  value: number;
  showValue?: boolean;
}

export default function PercentileBar({
  label,
  value,
  showValue = true,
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
            fontSize: "10px",
            letterSpacing: "0.08em",
          }}
        >
          {label}
        </span>
        <div className="flex items-center gap-1.5">
          {showValue && (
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
          )}
          <span
            className="text-[9px] px-1 py-0.5 rounded"
            style={{
              color,
              background: `${color}15`,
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
        style={{ background: "rgba(255,255,255,0.06)" }}
      >
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{
            width: `${value}%`,
            background: `linear-gradient(90deg, ${color}60, ${color})`,
            boxShadow: `0 0 8px ${color}50`,
          }}
        />
      </div>
    </div>
  );
}
