import { pageMetadata } from "@/lib/metadata";
import { DRAFT_YEAR } from "@/lib/site";
import MockClient from "./MockClient";

export const metadata = pageMetadata({
  title: `${DRAFT_YEAR} NFL Mock Draft Simulator`,
  description:
    `Simulate the ${DRAFT_YEAR} NFL Draft. Make picks for all 32 teams across 7 rounds, fill team needs, and build your ideal mock draft scenario.`,
  path: "/mock",
  keywords: [
    `${DRAFT_YEAR} NFL Mock Draft`,
    "NFL Mock Draft Simulator",
    `NFL Draft Simulator ${DRAFT_YEAR}`,
    `Mock Draft ${DRAFT_YEAR}`,
  ],
});

export default function Page() {
  return <MockClient />;
}
