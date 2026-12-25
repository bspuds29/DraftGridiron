/** Kickoff times, shown in Eastern time like the TV listings. */
const ZONE = "America/New_York";
export const HOUR_MS = 3_600_000;
/** A game is dropped from a list once it is surely over. */
const GAME_HOURS = 4;

const format = (start: string, options: Intl.DateTimeFormatOptions, locale = "en-US") =>
  new Intl.DateTimeFormat(locale, { timeZone: ZONE, ...options }).format(new Date(start));

/** "2026-12-31", to group and sort by. */
export const gameDate = (start: string) => format(start, {}, "en-CA");
export const gameDay = (start: string) => format(start, { weekday: "long", month: "long", day: "numeric" });
export const gameTime = (start: string) => `${format(start, { hour: "numeric", minute: "2-digit" }).replace(":00", "")} ET`;

/** `hour` comes from useHour. */
export const isLeft = ({ start }: { start: string }, hour: number) => Date.parse(start) / HOUR_MS + GAME_HOURS > hour;
