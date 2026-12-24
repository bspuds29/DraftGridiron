/**
 * What draft picks are worth in a trade, for the mock draft and the trade calculator.
 *
 * This is Rich Hill's chart, by way of nflverse. Of six charts tried on the 521 trades of only
 * picks since 2006, it came closest: 70% were within 10% of even and 89% within 20%.
 * The chart has a slip at pick 64 (76.7, less than pick 65), which is evened out here.
 */
import DRAFT_ORDER from "./classes/2027/draft-order.json";
import PICK_TRADES from "./classes/2027/pick-trades.json";
import { DRAFT_YEAR } from "./site";
import { TEAM_ABBRS } from "./teams";

const VALUES = [
  1000, 717.2, 514.3, 490.5, 467.8, 446.1, 425.5, 405.8, 387, 369.1, 357.6, 346.5, 335.7, 325.3, 315.2, 305.4, 295.9, 286.7,
  277.8, 269.2, 260.8, 252.7, 244.9, 237.2, 229.9, 222.7, 215.8, 209.1, 202.6, 196.3, 190.2, 184.3, 179.5, 174.9, 170.4, 166,
  161.7, 157.5, 153.4, 149.4, 145.6, 141.8, 138.2, 134.6, 131.1, 127.7, 124.4, 121.2, 118.1, 115, 112, 109.1, 106.3, 103.6,
  100.9, 98.3, 95.7, 93.3, 90.8, 88.5, 86.2, 84, 81.8, 79.9, 78, 76.2, 74.6, 73, 71.4, 69.8, 68.3, 66.8, 65.4, 63.9, 62.5,
  61.2, 59.9, 58.5, 57.3, 56, 54.8, 53.6, 52.4, 51.3, 50.2, 49.1, 48, 47, 45.9, 44.9, 44, 43, 42.1, 41.1, 40.3, 39.4, 38.5,
  37.7, 36.9, 36.1, 35.3, 34.5, 33.7, 33, 32.3, 31.6, 30.9, 30.2, 29.5, 28.9, 28.2, 27.6, 27, 26.4, 25.8, 25.2, 24.7, 24.1,
  23.6, 23.4, 22.6, 22.1, 21.6, 21.1, 20.7, 20.2, 19.8, 19.3, 18.9, 18.5, 18.1, 17.7, 17.3, 16.9, 16.5, 16.2, 15.8, 15.5,
  15.1, 14.8, 14.5, 14.2, 13.8, 13.5, 13.2, 12.9, 12.7, 12.4, 12.1, 11.8, 11.6, 11.3, 11.1, 10.8, 10.6, 10.4, 10.1, 9.9, 9.7,
  9.5, 9.3, 9.1, 8.9, 8.7, 8.5, 8.3, 8.1, 7.9, 7.8, 7.6, 7.4, 7.3, 7.1, 6.9, 6.8, 6.6, 6.5, 6.3, 6.2, 6.1, 5.9, 5.8, 5.7,
  5.6, 5.4, 5.3, 5.2, 5.1, 5, 4.9, 4.8, 4.7, 4.5, 4.5, 4.3, 4.2, 4.2, 4.1, 4, 3.9, 3.8, 3.7, 3.6, 3.6, 3.5, 3.4, 3.3, 3.3,
  3.2, 3.1, 3, 3, 2.9, 2.9, 2.8, 2.7, 2.7, 2.6, 2.5, 2.5, 2.4, 2.4, 2.3, 2.3, 2.2, 2.2, 2.1, 2.1, 2, 2, 1.9, 1.9, 1.9, 1.8,
  1.8, 1.8, 1.7, 1.7, 1.6, 1.6, 1.6, 1.5, 1.5, 1.5, 1.4, 1.4, 1.4, 1.3, 1.3, 1.3, 1.2, 1.2, 1.2, 1.2, 1.1, 1.1, 1.1, 1.1, 1.1,
  1, 1, 1,
];

export const pickValue = (pick: number) => VALUES[Math.min(pick, VALUES.length) - 1];

/** The pick whose value is closest. */
export function pickWorth(value: number) {
  return VALUES.reduce((best, v, i) => (Math.abs(v - value) < Math.abs(VALUES[best] - value) ? i : best), 0) + 1;
}

export interface FuturePick {
  id: string;
  /** Who holds the pick now. */
  teamAbbr: string;
  /** Whose pick it was, if it was traded. */
  originalTeam?: string;
  year: number;
  round: number;
  note?: string;
}

/**
 * Counted as the middle of its round, and half as much for each year of waiting. In the trades
 * since 2011 that included one pick of the next year, that pick went for about half.
 */
export const futurePickValue = ({ round, year }: Pick<FuturePick, "round" | "year">) =>
  pickValue(round * 32 - 16) * 0.5 ** (year - DRAFT_YEAR);

/** Every team's picks in rounds 1 to 3 of the next three drafts, with known trades applied. */
export const FUTURE_PICKS: FuturePick[] = [1, 2, 3].flatMap((yearsOut) =>
  [1, 2, 3].flatMap((round) =>
    TEAM_ABBRS.map((team) => {
      const year = DRAFT_YEAR + yearsOut;
      const id = `${team}-${year}-${round}`;
      const trade = PICK_TRADES.future.find((t) => t.year === year && t.round === round && t.from === team);
      return trade
        ? { id, teamAbbr: trade.to, originalTeam: team, year, round, note: `via ${team} (${trade.note})` }
        : { id, teamAbbr: team, year, round };
    }),
  ),
);

export interface TeamPick {
  round: number;
  /** Overall number, counting from the first pick of the draft. */
  pick: number;
  owner: string;
  /** The team the pick came from. */
  via?: string;
}

export const ORDER_UPDATED = DRAFT_ORDER.updated;

/** Every pick of this draft, if the season ended today. */
export const DRAFT_PICKS: TeamPick[] = (DRAFT_ORDER.rounds as { abbr: string; via?: string }[][])
  .flatMap((picks, i) => picks.map(({ abbr, via }) => ({ round: i + 1, owner: abbr, via })))
  .map((pick, i) => ({ ...pick, pick: i + 1 }));
