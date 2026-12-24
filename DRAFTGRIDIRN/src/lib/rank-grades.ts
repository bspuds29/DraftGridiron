import type { RoundProjection } from "@/types";

/** Grade out of 99 that goes with an overall rank. */
export function gradeFromRank(r: number): number {
  if (r <= 5)   return Math.round(99 - (r - 1) * 0.5);
  if (r <= 15)  return Math.round(97 - (r - 5) * 0.7);
  if (r <= 32)  return Math.round(90 - (r - 15) * 0.47);
  if (r <= 64)  return Math.round(82 - (r - 32) * 0.25);
  if (r <= 105) return Math.round(74 - (r - 64) * 0.15);
  if (r <= 160) return Math.round(68 - (r - 105) * 0.1);
  if (r <= 250) return Math.round(63 - (r - 160) * 0.056);
  if (r <= 400) return Math.round(58 - (r - 250) * 0.033);
  return Math.max(45, Math.round(53 - (r - 400) * 0.022));
}

/** Round a player ranked here would be expected to go in. */
export function roundFromRank(r: number): RoundProjection {
  if (r <= 32)  return "R1";
  if (r <= 64)  return "R2";
  if (r <= 105) return "R3";
  if (r <= 260) return "R4-7";
  return "UDFA";
}
