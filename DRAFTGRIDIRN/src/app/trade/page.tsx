import { pageMetadata } from "@/lib/metadata";
import { DRAFT_YEAR } from "@/lib/site";
import TradeClient from "./TradeClient";

export const metadata = pageMetadata({
  title: `${DRAFT_YEAR} NFL Draft Trade Calculator`,
  description:
    `Pick two teams, tap the ${DRAFT_YEAR} NFL Draft picks each one sends, and see who wins the trade. Uses the value chart closest to real NFL trades.`,
  path: "/trade",
  keywords: [
    "NFL Draft Trade Calculator",
    "NFL Draft Pick Value Chart",
    `${DRAFT_YEAR} NFL Draft Trades`,
    "Draft Pick Trade Value",
  ],
});

export default function Page() {
  return <TradeClient />;
}
