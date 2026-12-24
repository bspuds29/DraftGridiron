import { pageMetadata } from "@/lib/metadata";
import { DRAFT_YEAR } from "@/lib/site";
import AnalyticsClient from "./AnalyticsClient";

export const metadata = pageMetadata({
  title: `${DRAFT_YEAR} NFL Draft Analytics`,
  description:
    `Advanced ${DRAFT_YEAR} NFL Draft analytics — positional scarcity heat maps, athletic testing rankings, combine leaders, and class-wide insights.`,
  path: "/analytics",
  keywords: [
    `NFL Draft Analytics ${DRAFT_YEAR}`,
    "NFL Draft Positional Scarcity",
    `NFL Combine Leaders ${DRAFT_YEAR}`,
    "NFL Draft Class Analysis",
  ],
});

export default function Page() {
  return <AnalyticsClient />;
}
