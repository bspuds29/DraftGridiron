import { GAME_START, getGameDays, getGamePlayers } from "@/lib/daily-game";
import { pageMetadata } from "@/lib/metadata";
import { DRAFT_YEAR } from "@/lib/site";
import GuessClient from "./GuessClient";

export const metadata = pageMetadata({
  title: "Who's that Prospect? A Daily NFL Draft Game",
  description:
    `A new ${DRAFT_YEAR} NFL Draft prospect every day. Start with a silhouette, get a new clue after every miss, and name the player in six guesses.`,
  path: "/guess",
  keywords: ["NFL Draft Game", "Guess the Football Player", "Daily NFL Game", `${DRAFT_YEAR} NFL Draft Prospects`],
});

export default function Page() {
  return <GuessClient start={GAME_START} days={getGameDays()} players={getGamePlayers()} />;
}
