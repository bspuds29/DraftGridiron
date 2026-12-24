import type { CSSProperties } from "react";
import RadarChart from "@/components/charts/RadarChart";
import PercentileBar from "@/components/ui/PercentileBar";
import type { Percentile, PlayerPercentiles } from "@/lib/percentiles";

interface Props {
  percentiles: PlayerPercentiles;
  /** Look of the boxes, which differs between the side panel and the full profiles. */
  boxClassName: string;
  boxStyle: CSSProperties;
  chartSize?: number;
  color?: string;
}

/** A shape needs three corners; with fewer parts only the bars are shown. */
const MIN_CORNERS = 3;

/** The player graph with the numbers behind it, then every stat that makes up production. */
export default function PercentileCards({ percentiles, boxClassName, boxStyle, chartSize = 240, color }: Props) {
  const { profile, profileNote, stats, statsNote } = percentiles;

  const bars = (title: string, items: Percentile[], note: string) => (
    <>
      <div className="text-[11px] uppercase tracking-widest" style={{ color: "var(--text3)", letterSpacing: "0.12em" }}>{title}</div>
      {items.map((item) => <PercentileBar key={item.label} {...item} />)}
      <p className="text-xs leading-relaxed" style={{ color: "var(--text3)" }}>{note}</p>
    </>
  );

  return (
    <>
      <div className={`${boxClassName} space-y-3`} style={boxStyle}>
        {profile.length >= MIN_CORNERS && (
          <div className="flex justify-center">
            <RadarChart metrics={profile} size={chartSize} color={color} />
          </div>
        )}
        {bars("Player Profile", profile, profileNote)}
      </div>
      {statsNote && (
        <div className={`${boxClassName} space-y-3`} style={boxStyle}>
          {bars("Production Stats", stats, statsNote)}
        </div>
      )}
    </>
  );
}
