/**
 * Season and site settings. To roll the site over to a new draft class:
 *   1. Add its data in src/lib/classes/<year> and list it first in player-pages.ts.
 *   2. Point prospects-data.ts, scouting-reports.ts, headshots.ts and college-stats.ts at it.
 *   3. Change DRAFT_YEAR, DRAFT_DATE and REPORTS_READY here.
 * The old class keeps its player pages, marked as a past class.
 */
export const DRAFT_YEAR = 2027;
/** First day of the draft, used by the countdown. */
export const DRAFT_DATE = "2027-04-29";

/** False while no scouting report is written for this class: every one says "Coming soon!". */
export const REPORTS_READY: boolean = false;

export const SITE_NAME = "Draft Gridiron";

/**
 * Canonical origin. NEXT_PUBLIC_SITE_URL wins; otherwise Vercel supplies the
 * project's production domain, so adding a custom domain needs no code change.
 */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "https://project-fm5w7.vercel.app");

export const OG_IMAGE = "https://i.ibb.co/5hkvXGZr/Modern-DG-logo-with-gradient-colors.png";
