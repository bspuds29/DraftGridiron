"use client";

import { useState } from "react";
import { getLogoMark } from "@/lib/college-logos";
import styles from "@/styles/profile.module.css";

/** The player beside a faded school logo, or initials when there is no photo. */
export default function HeroPhoto({ name, school, photo }: { name: string; school: string; photo: string | null }) {
  const [failed, setFailed] = useState(false);
  const logo = getLogoMark(school, 500);
  return (
    <div className={styles.art}>
      {logo && (
        <img
          src={logo}
          alt=""
          className={styles.mark}
          onError={(e) => { e.currentTarget.style.visibility = "hidden"; }}
        />
      )}
      {photo && !failed ? (
        <img src={photo} alt={name} width={600} height={436} fetchPriority="high" className={styles.face} onError={() => setFailed(true)} />
      ) : (
        <span className={styles.initials} aria-hidden="true">{name.split(" ").map((n) => n[0]).join("").slice(0, 2)}</span>
      )}
    </div>
  );
}
