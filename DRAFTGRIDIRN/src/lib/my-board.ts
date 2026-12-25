/** The visitor's own big board: where it is saved, and what is shared of it. */
import type { PictureChoice } from "@/components/ui/SharePicture";
import type { Prospect } from "@/types";
import { DRAFT_YEAR } from "./site";
import { isoToday } from "./utils";

export type BoardScope = "ALL" | "TOP100" | "TOP50" | "TOP30";
export const BOARD_KEY = `dg_myboard_${DRAFT_YEAR}`;

export function hasMyBoard() {
  try {
    return localStorage.getItem(BOARD_KEY) !== null;
  } catch {
    return false;
  }
}

/** False when the browser does not let the site save anything. */
export function saveMyBoard(scope: BoardScope, ids: string[]) {
  try {
    localStorage.setItem(BOARD_KEY, JSON.stringify({ scope, ids }));
    return true;
  } catch {
    return false;
  }
}

export const BOARD_MESSAGE = `My ${DRAFT_YEAR} NFL Draft big board, made on Draft Gridiron.`;

export function boardPictures(board: Prospect[]): PictureChoice[] {
  const sizes = [10, 20, 32].filter((size) => size <= board.length);
  return (sizes.length ? sizes : [board.length]).map((size) => ({
    label: `Top ${size}`,
    picture: () => ({
      title: "My Big Board",
      subtitle: `My top ${size} for the ${DRAFT_YEAR} NFL Draft`,
      rows: board.slice(0, size).map((player, i) => ({ number: i + 1, player })),
    }),
  }));
}

export async function boardLink(board: Pick<Prospect, "id" | "overall_rank">[]) {
  const { encodeBoard } = await import("./board-link");
  const code = encodeBoard(board, isoToday());
  return code && `${window.location.origin}/board/${code}`;
}
