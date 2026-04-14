import { Position } from "@/types";

export function getPositionColor(position: Position): {
  color: string;
  bg: string;
} {
  const map: Record<Position, { color: string; bg: string }> = {
    QB:   { color: "#ff6b35", bg: "rgba(255,107,53,0.15)" },
    WR:   { color: "#00e5ff", bg: "rgba(0,229,255,0.1)" },
    TE:   { color: "#ffd700", bg: "rgba(255,215,0,0.1)" },
    OT:   { color: "#a855f7", bg: "rgba(168,85,247,0.1)" },
    IOL:  { color: "#a855f7", bg: "rgba(168,85,247,0.1)" },
    EDGE: { color: "#ff3d57", bg: "rgba(255,61,87,0.1)" },
    DL:   { color: "#ff8c00", bg: "rgba(255,140,0,0.1)" },
    LB:   { color: "#ffa500", bg: "rgba(255,165,0,0.1)" },
    CB:   { color: "#7fff00", bg: "rgba(127,255,0,0.1)" },
    S:    { color: "#00c882", bg: "rgba(0,200,130,0.1)" },
    RB:   { color: "#ff69b4", bg: "rgba(255,105,180,0.1)" },
    P:    { color: "#8fa3bf", bg: "rgba(143,163,191,0.1)" },
    K:    { color: "#8fa3bf", bg: "rgba(143,163,191,0.1)" },
    LS:   { color: "#6b7f9a", bg: "rgba(107,127,154,0.1)" },
  };
  return map[position] || { color: "#8fa3bf", bg: "rgba(143,163,191,0.1)" };
}

export function formatHeight(inches?: number): string {
  if (!inches) return "—";
  const ft = Math.floor(inches / 12);
  const rem = inches - ft * 12;
  const in_ = Math.floor(rem);
  const eighths = Math.round((rem - in_) * 8);
  if (eighths === 0) return `${ft}'${in_}"`;
  return `${ft}'${in_}\u00a0${eighths}/8"`;
}

/** Format a raw NFL measurement int like 3218 → 32 2/8" → "32 1/4\"" */
export function formatMeasurement(raw?: number): string {
  if (!raw) return "—";
  const base = Math.floor(raw / 100);
  const eighths = Math.floor((raw % 100) / 10);
  if (eighths === 0) return `${base}"`;
  return `${base} ${eighths}/8"`;
}

export function formatForty(time?: number): string {
  if (!time) return "—";
  return time.toFixed(2);
}

export function formatRAS(ras?: number): string {
  if (!ras) return "—";
  return ras.toFixed(2);
}

export function getPercentileClass(pct: number): string {
  if (pct >= 90) return "pct-elite";
  if (pct >= 75) return "pct-great";
  if (pct >= 60) return "pct-good";
  if (pct >= 40) return "pct-average";
  return "pct-below";
}

export function getPercentileColor(pct: number): string {
  if (pct >= 90) return "#7fff00";
  if (pct >= 75) return "#00e5ff";
  if (pct >= 60) return "#ffd700";
  if (pct >= 40) return "#8fa3bf";
  return "#ff3d57";
}

export function getGradeColor(grade: number): string {
  if (grade >= 90) return "#7fff00";
  if (grade >= 80) return "#00e5ff";
  if (grade >= 70) return "#ffd700";
  if (grade >= 60) return "#ffa500";
  return "#ff3d57";
}

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function getRoundColor(round?: string): string {
  switch (round) {
    case "R1":   return "#7fff00";
    case "R2":   return "#00e5ff";
    case "R3":   return "#ffd700";
    case "R4-7": return "#ffa500";
    case "UDFA": return "#8fa3bf";
    default:     return "#8fa3bf";
  }
}

export function getPositionMetrics(position: Position): string[] {
  const metricMap: Record<Position, string[]> = {
    QB:   ["Arm Talent", "Accuracy", "Mobility", "Pocket Poise", "Vision", "Leadership"],
    WR:   ["Route Running", "Separation", "Hands", "YAC", "Blocking", "Athleticism"],
    TE:   ["Blocking", "Route Running", "Hands", "Athleticism", "Separation", "Versatility"],
    OT:   ["Pass Block", "Run Block", "Athleticism", "Technique", "Anchor", "Footwork"],
    IOL:  ["Pass Block", "Run Block", "Power", "Technique", "Awareness", "Athleticism"],
    EDGE: ["Pass Rush", "Run Defense", "First Step", "Bend", "Power", "Counter Moves"],
    DL:   ["Pass Rush", "Run Defense", "Power", "Technique", "Motor", "Athleticism"],
    LB:   ["Coverage", "Run Defense", "Pass Rush", "Athleticism", "Instincts", "Tackling"],
    CB:   ["Coverage", "Ball Skills", "Press", "Zone", "Athleticism", "Tackling"],
    S:    ["Coverage", "Run Defense", "Ball Skills", "Range", "Athleticism", "Leadership"],
    RB:   ["Vision", "Burst", "Receiving", "Pass Block", "Elusiveness", "Power"],
    P:    ["Hang Time", "Distance", "Accuracy", "Consistency", "Directional", "Athleticism"],
    K:    ["Distance", "Accuracy", "Kickoffs", "Consistency", "Clutch", "Leg Strength"],
    LS:   ["Snap Speed", "Accuracy", "Blocking", "Consistency", "Durability", "Athleticism"],
  };
  return metricMap[position] || ["Athleticism", "Technique", "Production", "Upside", "Motor", "Intangibles"];
}

export function daysUntilDraft(draftDate = "2026-04-23"): number {
  const now = new Date();
  const draft = new Date(draftDate);
  const diff = draft.getTime() - now.getTime();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}
