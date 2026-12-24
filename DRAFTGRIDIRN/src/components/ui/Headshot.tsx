"use client";

import { useState } from "react";
import { HEADSHOTS, resizedPhoto } from "@/lib/headshots";
import { alpha, getPositionColor, ink } from "@/lib/utils";
import type { Prospect } from "@/types";

interface Props {
  prospect: Pick<Prospect, "id" | "name" | "position">;
  size?: number;
  /** For a player from a past class, whose photo is not in this year's list. */
  photo?: string | null;
}

/** A small square photo to sit beside a player's name, or their initials without one. */
export default function Headshot({ prospect, size = 36, photo }: Props) {
  const [failed, setFailed] = useState<string | null>(null);
  const url = photo === undefined ? HEADSHOTS[prospect.id] : photo;
  const { color } = getPositionColor(prospect.position);
  return (
    <div
      className="flex-shrink-0 rounded-md overflow-hidden flex items-center justify-center"
      style={{ width: size, height: size, background: alpha(color, 8), border: `1px solid ${alpha(color, 20)}` }}
      aria-hidden="true"
    >
      {url && failed !== url ? (
        <img
          src={resizedPhoto(url, size * 2.75, size * 2)}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover object-top"
          onError={() => setFailed(url)}
        />
      ) : (
        <span className="text-[15px] font-bold" style={{ color: ink(color) }}>
          {prospect.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
        </span>
      )}
    </div>
  );
}
