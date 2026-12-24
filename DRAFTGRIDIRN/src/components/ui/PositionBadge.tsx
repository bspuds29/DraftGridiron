import { Position } from "@/types";
import { alpha, getPositionColor, ink } from "@/lib/utils";

interface PositionBadgeProps {
  position: Position;
  size?: "sm" | "md" | "lg";
}

export default function PositionBadge({ position, size = "md" }: PositionBadgeProps) {
  const { color, bg } = getPositionColor(position);

  const sizeClasses = {
    sm: "min-w-[48px] text-base px-2 py-0.5",
    md: "text-[17px] px-2.5 py-1",
    lg: "text-lg px-3 py-1.5",
  };

  return (
    <span
      className={`inline-flex items-center justify-center font-bold rounded leading-tight ${sizeClasses[size]}`}
      style={{
        color: ink(color),
        background: bg,
        border: `1px solid ${alpha(color, 25)}`,
      }}
    >
      {position}
    </span>
  );
}
