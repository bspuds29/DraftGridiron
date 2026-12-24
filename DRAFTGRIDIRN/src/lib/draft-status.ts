import type { EntryStatus, Prospect } from "@/types";

/** "2026-12-23" → "December 23". */
export const formatMonthDay = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });

export const STATUS_LABELS: Record<EntryStatus, string> = {
  open: "No word yet",
  declared: "Declared",
  senior: "In automatically",
};

/** One line on whether the player is in the draft. Null for a past class. */
export function entryLine({ entry }: Prospect): string | null {
  if (!entry) return null;
  if (entry.status === "declared") return entry.date ? `Declared on ${formatMonthDay(entry.date)}` : "Declared";
  return entry.status === "senior" ? "Doesn't need to declare" : "No decision announced yet";
}
