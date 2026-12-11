import type { Metadata } from 'next';
import { fetchAllData, fetchTeams } from '@/lib/supabase-server';
import { computeThisWeekStats } from '@/lib/thisWeekStats';
import { SITE_URL } from '@/lib/config';
import ThisWeekClient from '@/components/thisweek/ThisWeekClient';

// Revalidate cached page once per day, matching the team/article pages.
// Note: this only affects the historical (Supabase) half of the page — the
// live ESPN scores are fetched client-side on every page load, uncached.
export const revalidate = 86400;

export const metadata: Metadata = {
  title: 'This Week',
  description: 'Live NFL scores for this week\'s matchups, with historical coin toss trends for every team.',
  alternates: { canonical: `${SITE_URL}/this-week` },
  openGraph: {
    title: 'This Week — NFLTossStats.com',
    description: 'Live NFL scores with historical coin toss trends for every matchup.',
    url: `${SITE_URL}/this-week`,
    images: [{ url: `${SITE_URL}/opengraph-image` }],
  },
};

export default async function ThisWeekPage() {
  const [{ tosses, games }, teams] = await Promise.all([fetchAllData(), fetchTeams()]);

  return <ThisWeekClient stats={computeThisWeekStats(tosses, games)} teams={teams} />;
}
