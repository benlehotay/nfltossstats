import { fetchAllTosses, fetchAllGames, fetchTeams } from '@/lib/supabase-server';
import HomeClient from '@/components/home/HomeClient';

// Revalidate cached page once per day, matching the team/article pages.
export const revalidate = 86400;

export default async function HomePage() {
  const [tosses, games, teams] = await Promise.all([
    fetchAllTosses(),
    fetchAllGames(),
    fetchTeams(),
  ]);

  return <HomeClient tosses={tosses} games={games} teams={teams} />;
}
