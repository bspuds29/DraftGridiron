"use client";

import { getGradeColor } from "@/lib/utils";

interface GradeBarProps {
  grade: number;
  maxGrade?: number;
  showLabel?: boolean;
  height?: number;
}

export default function GradeBar({
  grade,
  maxGrade = 100,
  showLabel = true,
  height = 4,
}: GradeBarProps) {
  const pct = Math.min(100, (grade / maxGrade) * 100);
  const color = getGradeColor(grade);

  return (
    <div className="flex items-center gap-2 w-full">
      {showLabel && (
        <span
          className="text-sm font-bold tabular-nums w-8 text-right"
          style={{
            color,
            fontFamily: "var(--font-space-mono, monospace)",
            fontSize: "13px",
          }}
        >
          {grade}
        </span>
      )}
      <div
        className="flex-1 rounded-full overflow-hidden"
        style={{
          background: "var(--track-bg)",
          height: `${height}px`,
        }}
      >
        <div
          className="h-full rounded-full transition-[width] duration-500"
          style={{
            width: `${pct}%`,
            background: color,
          }}
        />
      </div>
    </div>
  );
}
