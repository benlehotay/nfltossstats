# nfltossstats.com

Next.js site showing every NFL coin toss since 2000: team pages, records, analytics,
matchups, plain-English search, articles, and a live "This Week" view.

The data is collected and loaded into Supabase by the scraper in the parent folder
(`../README.md`). This app only **reads** the database.

## How data reaches a page

```
Supabase (coin_tosses + games + teams)
   │  lib/supabase-server.ts  fetchDataset(): pages through both tables,
   │                          packs them with lib/tossData.ts, cached 24h
   ▼
Server (Vercel, while building each page)
   ├─ Home, This Week   → compute the numbers, send only the results
   ├─ Team pages, articles → compute from the decoded dataset
   └─ Records, Analytics, Matchup, Search → send the compact dataset (~0.6 MB);
                           the browser decodes it and filters it interactively
```

- Every page is pre-built and rebuilt at most once a day (`revalidate = 86400`).
- `POST /api/revalidate` with header `x-revalidate-secret: $REVALIDATE_SECRET` drops
  that cache at once. `supabase_sync.py push` calls it automatically after loading
  new games; `python supabase_sync.py refresh-site` calls it by hand.
- Live scores on This Week come straight from ESPN in the visitor's browser (`lib/espn.ts`).

## Environment variables

| Name | Where | Value |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `.env.local` + Vercel | `https://<project>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `.env.local` + Vercel | Supabase **publishable** key (`sb_publishable_...`), read-only |
| `REVALIDATE_SECRET` | Vercel (+ scraper `.env`) | any long random string; same value in both places |
| `NEXT_PUBLIC_SITE_URL` | optional | defaults to `https://www.nfltossstats.com` |

Never put the Supabase **secret** key in this app.

## Working on it

```powershell
npm install
npm run dev        # http://localhost:3000
npm run lint       # should report 0 problems
npm run build      # what Vercel runs
```

Pushing to `main` on GitHub deploys to production on Vercel; other branches get a
preview URL.

## Where things live

```
app/            routes (one folder per page), api/revalidate
components/     page UIs (home, records, analytics, matchup, search, team, articles, thisweek)
lib/
  supabase-server.ts  all database reads
  tossData.ts         compact encode/decode of the full dataset
  calculations.ts     team stats, records, opponent breakdowns
  homeStats.ts        homepage numbers        thisWeekStats.ts  This Week numbers
  articleUtils.ts     article computations    teamSummary.ts    league rankings
  tossUtils.ts        sorting, labels, gameWinner(), DEFER_RULE_SEASON (2008)
  search/             plain-English search parser + answerer
```

Defer statistics only count 2008 onward (deferring wasn't allowed before), and tied
games have no winner (`gameWinner()` returns null), so they are left out of win rates.
