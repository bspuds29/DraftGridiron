"use client";

import { alpha, getPercentileColor, ink } from "@/lib/utils";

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
      ? "Elite"
      : value >= 75
      ? "Great"
      : value >= 60
      ? "Good"
      : value >= 40
      ? "Average"
      : "Below average";

  return (
    <div className="space-y-1">
      <div className="flex justify-between items-end gap-3">
        <span
          className="text-base leading-tight"
          style={{ color: "var(--text2)" }}
        >
          {label}
          {detail && <span className="ml-1.5 font-semibold" style={{ color: "var(--text)" }}>{detail}</span>}
        </span>
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span
            className="text-lg leading-none font-bold"
            style={{ color: ink(color) }}
          >
            {value}
          </span>
          <span
            className="text-[15px] leading-tight px-1.5 py-0.5 rounded"
            style={{
              color: ink(color),
              background: alpha(color, 8),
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
