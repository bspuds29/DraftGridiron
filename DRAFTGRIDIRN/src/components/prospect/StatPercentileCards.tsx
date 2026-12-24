import type { CSSProperties } from "react";
import RadarChart from "@/components/charts/RadarChart";
import PercentileBar from "@/components/ui/PercentileBar";
import type { StatPercentiles } from "@/lib/percentiles";

interface Props {
  percentiles: StatPercentiles;
  /** Look of the two boxes, which differs between the side panel and the full profiles. */
  boxClassName: string;
  boxStyle: CSSProperties;
  chartSize?: number;
  color?: string;
}

/** The radar chart and the bars under it, from real college stats. */
export default function StatPercentileCards({ percentiles, boxClassName, boxStyle, chartSize = 240, color }: Props) {
  const { metrics, note } = percentiles;
  return (
    <>
      {metrics.length >= 3 && (
        <div className={`${boxClassName} flex justify-center`} style={boxStyle}>
          <RadarChart metrics={metrics} size={chartSize} color={color} />
        </div>
      )}
      <div className={`${boxClassName} space-y-3`} style={boxStyle}>
        <div className="text-[11px] uppercase tracking-widest" style={{ color: "var(--text3)", letterSpacing: "0.12em" }}>
          Stat Percentiles
        </div>
        {metrics.map((m) => (
          <PercentileBar key={m.label} label={m.label} detail={m.detail} value={m.value} />
        ))}
        <p className="text-xs leading-relaxed" style={{ color: "var(--text3)" }}>{note}</p>
      </div>
    </>
  );
}
