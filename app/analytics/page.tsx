import { fetchDataset, fetchTeams } from '@/lib/supabase-server';
import AnalyticsPageClient from '@/components/analytics/AnalyticsPageClient';

// Revalidate cached page once per day, matching the team/article pages.
export const revalidate = 86400;

export default async function AnalyticsPage() {
  // Full history in compact form (decoded in the browser for interactive filtering)
  const [data, teams] = await Promise.all([fetchDataset(), fetchTeams()]);

  return <AnalyticsPageClient data={data} teams={teams} />;
}
