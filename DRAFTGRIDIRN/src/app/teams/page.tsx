import { pageMetadata } from "@/lib/metadata";
import { DRAFT_YEAR } from "@/lib/site";
import TeamsClient from "./TeamsClient";

export const metadata = pageMetadata({
  title: `${DRAFT_YEAR} NFL Draft Team Needs`,
  description:
    `${DRAFT_YEAR} NFL Draft team needs matrix for all 32 NFL teams. See critical and high positional needs by conference and division heading into draft day.`,
  path: "/teams",
  keywords: [
    `NFL Draft Team Needs ${DRAFT_YEAR}`,
    "NFL Team Needs Matrix",
    "32 NFL Teams Draft Needs",
    `NFL Draft ${DRAFT_YEAR}`,
  ],
});

export default function Page() {
  return <TeamsClient />;
}
