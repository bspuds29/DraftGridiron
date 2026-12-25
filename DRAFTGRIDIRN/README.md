# Draft Gridiron

NFL draft big board, prospect profiles, mock draft simulator, team needs, analytics and historical redrafts.

Built with Next.js (App Router), React, TypeScript, Tailwind CSS and Recharts. Every page is static. There is no database: prospect data lives in `src/lib`, and each visitor's notes, custom board and mock draft are saved in their own browser.

## Run it

```bash
npm install
npm run dev
```

Before pushing:

```bash
npm run typecheck && npm run lint && npm run build
```

## Where things are

| Path | What it holds |
| --- | --- |
| `src/lib/site.ts` | Draft year, draft date, site name and URL. Start here for a new draft class. |
| `src/lib/classes/<year>/` | One draft class: rankings, reports, stats, headshots, combine numbers, draft results |
| `src/lib/prospects-data.ts`, `scouting-reports.ts`, `headshots.ts`, `college-stats.ts` | Point at the class the site currently covers |
| `src/lib/player-pages.ts` | Serves `/players/[slug]` for the current class and every past one |
| `src/lib/percentiles.ts` | The player graph and percentiles, worked out from each class's `stats.json`, `profile.json` and combine results |
| `src/lib/teams.ts` | Teams, divisions and draft needs, shared by Teams, Mock Draft and Redraft |
| `src/lib/classes/<year>/pick-trades.json` | Who owns each traded pick, kept by hand. `draft-order.json` beside it is written by `refresh-order.mjs` |
| `src/lib/pick-values.ts` | What picks are worth in a trade, for the mock draft and the trade calculator |
| `src/lib/combine-history/` | Past combine results by position. After each draft, run `node scripts/build-combine-history.mjs` |
| `src/lib/team-history.json`, `src/lib/college-history.json` | Each team's and college's last ten drafts. After each draft, run `node scripts/build-team-history.mjs` |
| `src/lib/historical-data.ts` | Past draft classes used by Redraft |
| `src/app/mock/MockClient.tsx` | Mock draft and trade logic |

## Data scripts

The player data script needs an API key. Put `CFBD_API_KEY=...` in `.env.local`, which git ignores, then run:

```bash
node scripts/refresh-class.mjs                                 # board, decisions, combine
node scripts/refresh-order.mjs                                 # draft order from the current standings
node --env-file=.env.local scripts/fetch-player-data.mjs       # stats, player profiles, headshots, size, conference
node --env-file=.env.local scripts/refresh-bowls.mjs           # bowl and playoff games left
```

Run the player data script last. Compensatory picks are not in the order until the NFL awards them in March. `fetch-cfbd-stats.mjs`, `fetch-headshots.mjs`, `generate-reports.mjs` and `build-historical-matches.mjs` hold the 2026 player list and only apply to that class.

## Environment

`NEXT_PUBLIC_SITE_URL` (optional) sets the public address used in the sitemap and share links. Without it, the Vercel production address is used.
