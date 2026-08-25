import { fetchAllTosses, fetchAllGames, fetchTeams } from '@/lib/supabase-server';
import AnalyticsPageClient from '@/components/analytics/AnalyticsPageClient';

// Revalidate cached page once per day, matching the team/article pages.
export const revalidate = 86400;

export default async function AnalyticsPage() {
  const [tosses, games, teams] = await Promise.all([
    fetchAllTosses(),
    fetchAllGames(),
    fetchTeams(),
  ]);

  return <AnalyticsPageClient tosses={tosses} games={games} teams={teams} />;
}
