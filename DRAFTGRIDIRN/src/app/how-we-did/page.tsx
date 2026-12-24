import { BOARD_YEAR, getBoardCheck, ROUND, TOP } from "@/lib/board-check";
import { pageMetadata } from "@/lib/metadata";
import HowWeDidClient from "./HowWeDidClient";

export const metadata = pageMetadata({
  title: `How Good Was Our ${BOARD_YEAR} Big Board?`,
  description:
    `Our ${BOARD_YEAR} NFL Draft big board next to the real picks: how many of the top ${TOP} we got right, our biggest misses, and how it compares with every year since 2016.`,
  path: "/how-we-did",
  keywords: [
    `${BOARD_YEAR} NFL Draft Results`,
    `${BOARD_YEAR} Big Board Accuracy`,
    "NFL Draft Big Board vs Actual Picks",
    `${BOARD_YEAR} NFL Draft Steals and Reaches`,
  ],
});

export default function Page() {
  return <HowWeDidClient year={BOARD_YEAR} total={TOP} round={ROUND} check={getBoardCheck()} />;
}
