"use client";

import { useTheme } from "@/components/layout/ThemeProvider";
import { getCollegeLogo } from "@/lib/college-logos";

function hideOnError(e: React.SyntheticEvent<HTMLImageElement>) {
  e.currentTarget.style.visibility = "hidden";
}

/** NFL team logo in the version made for the current theme, at twice its display size. */
export function TeamLogo({ abbr, size = 36 }: { abbr: string; size?: number }) {
  const folder = useTheme().theme === "dark" ? "500-dark" : "500";
  return (
    <img
      src={`https://a.espncdn.com/combiner/i?img=/i/teamlogos/nfl/${folder}/${abbr.toLowerCase()}.png&w=${size * 2}&h=${size * 2}`}
      alt={abbr}
      width={size}
      height={size}
      loading="lazy"
      className="flex-shrink-0 object-contain"
      onError={hideOnError}
    />
  );
}

/** NFL team logo for a field of the team's color. Decorative: the name is always printed next to it. */
export function TeamMark({ abbr, size, className }: { abbr: string; size: number; className?: string }) {
  return (
    <img
      src={`https://a.espncdn.com/combiner/i?img=/i/teamlogos/nfl/500-dark/${abbr.toLowerCase()}.png&w=${size * 2}&h=${size * 2}`}
      alt=""
      width={size}
      height={size}
      className={className}
      onError={hideOnError}
    />
  );
}

/** College logo. Decorative: the school name is always printed next to it. */
export function CollegeLogo({ school, size = 14 }: { school: string; size?: number }) {
  const src = getCollegeLogo(school, size * 2);
  if (!src) return null;
  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      className="college-logo flex-shrink-0 object-contain"
      onError={hideOnError}
    />
  );
}
