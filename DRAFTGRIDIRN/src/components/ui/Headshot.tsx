"use client";

import { useState } from "react";
import { HEADSHOTS } from "@/lib/headshots";
import { alpha, getPositionColor } from "@/lib/utils";
import type { Prospect } from "@/types";

const ESPN = "https://a.espncdn.com";

/** ESPN's resized copy at twice the shown height, for sharp screens. The originals are about 200 KB each. */
function smallPhoto(url: string, size: number) {
  if (!url.startsWith(`${ESPN}/i/`)) return url;
  return `${ESPN}/combiner/i?img=${url.slice(ESPN.length)}&w=${Math.round(size * 2.75)}&h=${size * 2}`;
}

/** A small square photo to sit beside a player's name, or their initials without one. */
export default function Headshot({ prospect, size = 36 }: { prospect: Prospect; size?: number }) {
  const [failed, setFailed] = useState<string | null>(null);
  const url = HEADSHOTS[prospect.id];
  const { color } = getPositionColor(prospect.position);
  return (
    <div
      className="flex-shrink-0 rounded-md overflow-hidden flex items-center justify-center"
      style={{ width: size, height: size, background: alpha(color, 8), border: `1px solid ${alpha(color, 20)}` }}
      aria-hidden="true"
    >
      {url && failed !== url ? (
        <img
          src={smallPhoto(url, size)}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover object-top"
          onError={() => setFailed(url)}
        />
      ) : (
        <span className="text-[11px] font-bold" style={{ color, fontFamily: "var(--font-orbitron, monospace)" }}>
          {prospect.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
        </span>
      )}
    </div>
  );
}
