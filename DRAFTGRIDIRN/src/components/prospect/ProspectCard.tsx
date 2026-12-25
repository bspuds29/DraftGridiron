"use client";

import Link from "next/link";
import { useState } from "react";
import { getLogoMark } from "@/lib/college-logos";
import { resizedPhoto } from "@/lib/headshots";
import type { CardInfo, Figure, SchoolColor } from "@/lib/prospect-cards";
import { formatHeight } from "@/lib/utils";
import type { Prospect } from "@/types";
import FollowStar from "./FollowStar";
import styles from "./prospect-card.module.css";

/** Shorter labels for the small cards. */
const SHORT: Record<string, string> = {
  "pass yard": "yard", "pass yards": "yards", "rush yard": "yard", "rush yards": "yards",
  "pass TD": "TD", "pass TDs": "TDs", "rush TD": "TD", "rush TDs": "TDs",
  "tackle for loss": "TFL", "tackles for loss": "TFL", "pass broken up": "breakup", "passes broken up": "breakups",
  interception: "INT", interceptions: "INTs", "inside the 20": "inside 20", longest: "long",
};

function shortFigure([value, label]: Figure) {
  if (label === "height") return value;
  if (label === "pounds") return `${value} lbs`;
  return `${value} ${SHORT[label] ?? label}`;
}

interface Props {
  prospect: Prospect;
  photo?: string;
  info: CardInfo;
  school?: SchoolColor;
  /** The number on the card: overall rank, or rank at the position. */
  rank?: number;
  /** The big card. */
  lead?: boolean;
  showPosition?: boolean;
  /** Shown in place of the stats. */
  note?: string;
}

/** A player on their school's color, linking to their page, with a star to follow them. */
export default function ProspectCard({ prospect: p, photo, info, school, rank, lead, showPosition, note }: Props) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const logo = getLogoMark(p.school, lead ? 500 : 240);
  const size = [p.height_in && formatHeight(p.height_in), p.weight_lbs && `${p.weight_lbs} lbs`].filter(Boolean);
  const meta = [showPosition && p.position, p.school, ...(lead && !info.sizeOnly ? size : [])].filter(Boolean).join(", ");

  return (
    <div className={`${styles.card} ${lead ? styles.lead : ""} ${school?.light ? styles.light : ""}`} style={school && { background: school.color }}>
      <Link href={`/players/${p.slug}`} prefetch={false} className={styles.body}>
        <div className={styles.stage}>
          {logo && (
            <img
              src={logo}
              alt=""
              loading="lazy"
              decoding="async"
              className={styles.mark}
              onError={(e) => { e.currentTarget.style.visibility = "hidden"; }}
            />
          )}
          <span className={styles.rank}>{rank}</span>
          {photo && !photoFailed ? (
            <img
              src={lead ? resizedPhoto(photo, 880, 638) : resizedPhoto(photo, 412, 300)}
              alt=""
              loading={lead ? "eager" : "lazy"}
              decoding="async"
              className={styles.face}
              onError={() => setPhotoFailed(true)}
            />
          ) : (
            <span className={styles.initials} aria-hidden="true">
              {p.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
            </span>
          )}
        </div>
        <div className={styles.plate}>
          <div className={styles.name}>{p.name}</div>
          <div className={styles.meta}>{meta}</div>
          {lead ? (
            <div className={styles.figures}>
              {info.figures.map(([value, label]) => (
                <div key={label}><b>{value}</b> <span>{label}</span></div>
              ))}
            </div>
          ) : (
            <div className={styles.line}>{note ?? info.figures.slice(0, 2).map(shortFigure).join(", ")}</div>
          )}
        </div>
      </Link>
      <FollowStar player={p} className={styles.star} />
    </div>
  );
}
