import { decodeBoard } from "./board-link";
import { sharedPlayer, type SharedPlayer } from "./shared-draft";

export interface SharedBold {
  player: SharedPlayer;
  place: number;
  consensus: number;
  /** Such as "20 spots higher". */
  gap: string;
}

export interface SharedBoard {
  day: string;
  total: number;
  players: SharedPlayer[];
  bold: SharedBold[];
}

export function readSharedBoard(code: string): SharedBoard | null {
  const board = decodeBoard(code);
  if (!board) return null;
  return {
    ...board,
    players: board.players.map(sharedPlayer),
    bold: board.bold.map(({ place, consensus }) => ({
      player: sharedPlayer(board.players[place - 1]),
      place,
      consensus,
      gap: `${Math.abs(consensus - place)} spots ${place < consensus ? "higher" : "lower"}`,
    })),
  };
}
