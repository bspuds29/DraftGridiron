import { pageMetadata } from "@/lib/metadata";
import { getCardInfo, getSchoolColors } from "@/lib/prospect-cards";
import { SEED_PROSPECTS } from "@/lib/prospects-data";
import { DRAFT_YEAR } from "@/lib/site";
import ProspectsClient from "./ProspectsClient";

export const metadata = pageMetadata({
  title: `${DRAFT_YEAR} NFL Draft Prospect Database`,
  description:
    `All ${SEED_PROSPECTS.length} prospects in the ${DRAFT_YEAR} NFL Draft with photos, college stats, size, and combine results. Browse the whole class or group it by position.`,
  path: "/players",
  keywords: [
    `${DRAFT_YEAR} NFL Draft Prospects`,
    "NFL Draft Database",
    "NFL Draft Grades",
    "NFL Combine Measurables",
    "Draft Prospect Rankings",
  ],
});

export default function Page() {
  return <ProspectsClient cards={getCardInfo()} schools={getSchoolColors()} />;
}
