import { pageMetadata } from "@/lib/metadata";
import { DRAFT_YEAR } from "@/lib/site";
import CompareClient from "./CompareClient";

export const metadata = pageMetadata({
  title: "Prospect Comparison Tool",
  description:
    `Compare any ${DRAFT_YEAR} NFL Draft prospects head-to-head. Side-by-side college stats, combine measurables, composite grades, and player comps.`,
  path: "/compare",
  keywords: [
    "NFL Draft Prospect Comparison",
    "Compare NFL Draft Prospects",
    "NFL Draft Side By Side",
    `${DRAFT_YEAR} NFL Draft`,
  ],
});

export default function Page() {
  return <CompareClient />;
}
