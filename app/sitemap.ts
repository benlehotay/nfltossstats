import { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/config';

const NFL_TEAMS = [
  'ARI', 'ATL', 'BAL', 'BUF', 'CAR', 'CHI', 'CIN', 'CLE',
  'DAL', 'DEN', 'DET', 'GB',  'HOU', 'IND', 'JAX', 'KC',
  'LAC', 'LAR', 'LV',  'MIA', 'MIN', 'NE',  'NO',  'NYG',
  'NYJ', 'PHI', 'PIT', 'SEA', 'SF',  'TB',  'TEN', 'WAS',
];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = SITE_URL;
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: base,              lastModified: now, changeFrequency: 'weekly', priority: 1.0 },
    { url: `${base}/analytics`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${base}/records`,   lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${base}/matchup`,   lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${base}/search`,    lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${base}/this-week`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${base}/teams`,     lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${base}/about`,     lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
  ];

  const teamRoutes: MetadataRoute.Sitemap = NFL_TEAMS.map(abbr => ({
    url: `${base}/team/${abbr}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  const articleSlugs = [
    'coin-toss-win-rate-rankings',
    'does-winning-nfl-coin-toss-matter',
    'nfl-coin-toss-streaks',
    'nfl-coin-toss-season-report',
    'nfl-coin-toss-defer-strategy',
    'super-bowl-coin-toss-history',
  ];

  const articleRoutes: MetadataRoute.Sitemap = articleSlugs.map(slug => ({
    url: `${base}/articles/${slug}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }));

  return [...staticRoutes, ...teamRoutes, ...articleRoutes];
}
