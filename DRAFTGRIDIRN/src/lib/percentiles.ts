import type { Prospect, ProspectPercentile } from "@/types";

export function getPercentilesByProspect(prospect: Prospect): ProspectPercentile[] {
  const base = Math.min(95, prospect.composite_grade);
  const rasBase = prospect.ras_score ? Math.round(prospect.ras_score * 10) : base - 5;

  const metricsByPos: Record<string, [string, number][]> = {
    QB: [["Arm Talent", base + 2], ["Accuracy", base - 3], ["Mobility", rasBase], ["Pocket Poise", base], ["Vision", base - 1], ["Leadership", base - 4]],
    WR: [["Route Running", base], ["Separation", base - 2], ["Hands", base - 1], ["YAC", rasBase], ["Blocking", base - 10], ["Athleticism", rasBase]],
    TE: [["Blocking", base - 5], ["Route Running", base - 3], ["Hands", base], ["Athleticism", rasBase], ["Separation", base - 4], ["Versatility", base - 2]],
    OT: [["Pass Block", base], ["Run Block", base - 2], ["Athleticism", rasBase], ["Technique", base - 1], ["Anchor", base - 3], ["Footwork", base - 2]],
    IOL: [["Pass Block", base - 1], ["Run Block", base], ["Power", base - 2], ["Technique", base - 3], ["Awareness", base], ["Athleticism", rasBase]],
    EDGE: [["Pass Rush", base + 3], ["Run Defense", base - 2], ["First Step", rasBase], ["Bend", base], ["Power", base - 1], ["Counter Moves", base - 3]],
    DL: [["Pass Rush", base + 5], ["Run Defense", base + 8], ["Power", base + 10], ["Technique", base], ["Motor", base + 3], ["Athleticism", rasBase]],
    LB: [["Coverage", base - 4], ["Run Defense", base], ["Pass Rush", base - 6], ["Athleticism", rasBase], ["Instincts", base - 2], ["Tackling", base - 1]],
    CB: [["Coverage", base + 2], ["Ball Skills", base - 2], ["Press", base - 1], ["Zone", base - 3], ["Athleticism", rasBase], ["Tackling", base - 5]],
    S: [["Coverage", base], ["Run Defense", base - 2], ["Ball Skills", base - 3], ["Range", base + 2], ["Athleticism", rasBase], ["Leadership", base - 4]],
    RB: [["Vision", base], ["Burst", rasBase], ["Receiving", base - 5], ["Pass Block", base - 12], ["Elusiveness", base - 2], ["Power", base - 3]],
    P: [["Hang Time", base], ["Distance", base - 2], ["Accuracy", base - 1], ["Consistency", base - 3], ["Directional", base - 4], ["Athleticism", rasBase]],
    K: [["Distance", base], ["Accuracy", base - 1], ["Kickoffs", base - 2], ["Consistency", base - 3], ["Clutch", base - 4], ["Leg Strength", base + 2]],
    LS: [["Snap Speed", base], ["Accuracy", base - 1], ["Blocking", base - 3], ["Consistency", base - 2], ["Durability", base - 4], ["Athleticism", rasBase]],
  };

  const metrics = metricsByPos[prospect.position] || metricsByPos["LB"];
  return metrics.map(([metric, raw], i) => ({
    id: `${prospect.id}-${i}`,
    prospect_id: prospect.id,
    metric_name: metric,
    percentile_value: Math.min(99, Math.max(20, raw)),
  }));
}
