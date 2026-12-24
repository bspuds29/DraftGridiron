import decisions from "./classes/2027/decisions.json";
import type { Position } from "@/types";

/** The NFL's calendar, checked December 24, 2026. The league can still move these. */
export const DEADLINE = "2027-01-19";
/** For players in the national championship game. */
export const TITLE_GAME_DEADLINE = "2027-01-28";
export const NFL_CALENDAR = "https://operations.nfl.com/calendar-events/nfl-important-dates";

/** A player from our boards who is going back to school. */
export interface Returning { name: string; position: Position; school: string; date: string }

/** Biggest names first. */
export const RETURNING = decisions.returning.map(({ name, position, school, date }) => ({ name, position, school, date })) as Returning[];
export const DECISIONS = { updated: decisions.refreshed, source: { name: "Pro Football Network", url: decisions.source } };
