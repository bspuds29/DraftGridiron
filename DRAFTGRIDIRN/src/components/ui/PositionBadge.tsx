import { Position } from "@/types";
import { alpha, getPositionColor } from "@/lib/utils";

interface PositionBadgeProps {
  position: Position;
  size?: "sm" | "md" | "lg";
}

export default function PositionBadge({ position, size = "md" }: PositionBadgeProps) {
  const { color, bg } = getPositionColor(position);

  const sizeClasses = {
    sm: "text-[11px] px-1.5 py-0.5",
    md: "text-[11px] px-2 py-1",
    lg: "text-sm px-3 py-1.5",
  };

  return (
    <span
      className={`inline-flex items-center font-bold rounded tracking-widest ${sizeClasses[size]}`}
      style={{
        color,
        background: bg,
        border: `1px solid ${alpha(color, 25)}`,
        fontFamily: "var(--font-orbitron, monospace)",
        letterSpacing: "0.1em",
      }}
    >
      {position}
    </span>
  );
}
