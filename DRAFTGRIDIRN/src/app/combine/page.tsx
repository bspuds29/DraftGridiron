import WR from "@/lib/combine-history/WR.json";
import COMBINE from "@/lib/classes/2027/combine.json";
import type { PastRow } from "@/lib/combine-check";
import { pageMetadata } from "@/lib/metadata";
import CombineClient from "./CombineClient";

export const metadata = pageMetadata({
  title: "Is That a Good 40? NFL Combine Results by Position",
  description:
    "Pick a position and a 40-yard dash time, or any combine drill, and see how it compares with every NFL combine result at that position since 2006.",
  path: "/combine",
  keywords: [
    "Is That a Good 40 Time",
    "NFL Combine Results by Position",
    "Average 40 Time by Position",
    "40-Yard Dash Percentile",
    "NFL Combine Calculator",
  ],
});

export default function Page() {
  return <CombineClient receivers={WR as unknown as PastRow[]} waiting={Object.keys(COMBINE.players).length === 0} />;
}
