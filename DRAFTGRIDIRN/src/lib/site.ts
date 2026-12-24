/**
 * Season and site settings. To roll the site over to a new draft class, change
 * DRAFT_YEAR and DRAFT_DATE here, then replace the data files in src/lib.
 */
export const DRAFT_YEAR = 2026;
/** First day of the draft, used by the countdown. */
export const DRAFT_DATE = "2026-04-23";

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
