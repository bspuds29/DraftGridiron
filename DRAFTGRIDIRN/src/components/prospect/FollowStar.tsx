"use client";

import { StarIcon } from "@/components/ui/icons";
import { toggleFollow, useIsFollowed, type Followed } from "@/hooks/useFollowed";

interface Props {
  player: Followed;
  className?: string;
  /** Shows a word beside the star. */
  labeled?: boolean;
  onToggle?: () => void;
}

/** Follows a player, or stops that. */
export default function FollowStar({ player, className, labeled, onToggle }: Props) {
  const on = useIsFollowed(player.id);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={`Follow ${player.name}`}
      onClick={(e) => {
        // Rows that hold a star do something of their own when clicked.
        e.stopPropagation();
        onToggle?.();
        toggleFollow(player);
      }}
      className={`follow-star ${className ?? ""}`}
    >
      <StarIcon size={labeled ? 18 : 20} filled={on} />
      {labeled && (on ? "Following" : "Follow")}
    </button>
  );
}
