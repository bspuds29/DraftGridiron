"use client";

import { useState } from "react";
import { HEADSHOTS, resizedPhoto } from "@/lib/headshots";
import type { Prospect } from "@/types";
import styles from "./compare.module.css";

/** A player's photo, or initials without one. Decorative: the name is always printed next to it. */
export default function PlayerPhoto({ player, width, lazy }: { player: Prospect; width: number; lazy?: boolean }) {
  const [failed, setFailed] = useState(false);
  const photo = HEADSHOTS[player.id];
  return photo && !failed ? (
    <img
      src={resizedPhoto(photo, width, width * 0.7255)}
      alt=""
      loading={lazy ? "lazy" : "eager"}
      decoding="async"
      className={styles.face}
      onError={() => setFailed(true)}
    />
  ) : (
    <span className={styles.initials} aria-hidden="true">{player.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}</span>
  );
}
