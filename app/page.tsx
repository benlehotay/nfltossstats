import { fetchAllData, fetchTeams } from '@/lib/supabase-server';
import { computeHomeStats } from '@/lib/homeStats';
import HomeClient from '@/components/home/HomeClient';

// Revalidate cached page once per day, matching the team/article pages.
export const revalidate = 86400;

export default async function HomePage() {
  const [{ tosses, games }, teams] = await Promise.all([fetchAllData(), fetchTeams()]);

  // Only the computed headline numbers go to the browser, not the raw history.
  return <HomeClient stats={computeHomeStats(tosses, games, teams)} teams={teams} />;
}
