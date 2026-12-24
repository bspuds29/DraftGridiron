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
| `src/lib/prospects-data.ts` | Prospect rankings, grades and measurables |
| `src/lib/scouting-reports.ts` | Written reports, served one at a time from `/api/reports/[id]` |
| `src/lib/teams.ts` | Teams, divisions and draft needs, shared by Teams, Mock Draft and Redraft |
| `src/lib/historical-data.ts` | Past draft classes used by Redraft |
| `src/lib/cfbd-*.json` | College stats and headshots written by the scripts below |
| `src/app/mock/MockClient.tsx` | Mock draft, pick order and trade logic |

## Data scripts

The CollegeFootballData scripts need an API key. Put `CFBD_API_KEY=...` in `.env.local`, which git ignores, then run:

```bash
node --env-file=.env.local scripts/fetch-cfbd-stats.mjs
node --env-file=.env.local scripts/fetch-headshots.mjs
```

## Environment

`NEXT_PUBLIC_SITE_URL` (optional) sets the public address used in the sitemap and share links. Without it, the Vercel production address is used.
