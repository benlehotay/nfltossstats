/**
 * Centralised site configuration.
 * Override NEXT_PUBLIC_SITE_URL in .env.local for staging / local development.
 */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.nfltossstats.com';

/** The 32 current franchises (team pages, sitemap, footer links). */
export const NFL_TEAMS = [
  'ARI', 'ATL', 'BAL', 'BUF', 'CAR', 'CHI', 'CIN', 'CLE',
  'DAL', 'DEN', 'DET', 'GB',  'HOU', 'IND', 'JAX', 'KC',
  'LAC', 'LAR', 'LV',  'MIA', 'MIN', 'NE',  'NO',  'NYG',
  'NYJ', 'PHI', 'PIT', 'SEA', 'SF',  'TB',  'TEN', 'WAS',
] as const;

/** Published articles: slug + short label (footer, sitemap, related links). */
export const ARTICLES = [
  { slug: 'coin-toss-win-rate-rankings', label: 'Win Rate Rankings' },
  { slug: 'does-winning-nfl-coin-toss-matter', label: 'Does the Toss Matter?' },
  { slug: 'nfl-coin-toss-streaks', label: 'Streak Leaderboard' },
  { slug: 'nfl-coin-toss-season-report', label: 'Season Report' },
  { slug: 'nfl-coin-toss-defer-strategy', label: 'Defer Strategy' },
  { slug: 'super-bowl-coin-toss-history', label: 'Super Bowl History' },
] as const;
