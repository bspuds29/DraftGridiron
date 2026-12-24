import { pageMetadata } from "@/lib/metadata";
import { ORDER_UPDATED } from "@/lib/pick-values";
import { DRAFT_YEAR } from "@/lib/site";
import { getTeamSummaries } from "@/lib/team-pages";
import TeamsClient from "./TeamsClient";

export const metadata = pageMetadata({
  title: `${DRAFT_YEAR} NFL Draft Team Needs and Picks`,
  description:
    `${DRAFT_YEAR} NFL Draft picks and team needs for all 32 teams, with prospects who fit. Pick your team or see them in draft order.`,
  path: "/teams",
  keywords: [
    `NFL Draft Team Needs ${DRAFT_YEAR}`,
    `${DRAFT_YEAR} NFL Draft Order`,
    "32 NFL Teams Draft Needs",
    `NFL Draft ${DRAFT_YEAR}`,
  ],
});

export default function Page() {
  return <TeamsClient teams={getTeamSummaries()} updated={ORDER_UPDATED} />;
}
