import { Suspense } from 'react';
import { fetchAllTosses, fetchAllGames, fetchTeams } from '@/lib/supabase-server';
import MatchupExplorer from '@/components/matchup/MatchupExplorer';

// Revalidate cached page once per day, matching the team/article pages.
export const revalidate = 86400;

export default async function MatchupPage() {
  const [tosses, games, teams] = await Promise.all([
    fetchAllTosses(),
    fetchAllGames(),
    fetchTeams(),
  ]);

  return (
    <div className="min-h-screen bg-[#0a0e27]">
      <div className="max-w-[1600px] mx-auto px-4 md:px-6 py-8">
        <Suspense fallback={
          <div className="min-h-screen bg-[#0a0e27] flex items-center justify-center">
            <div className="text-xl text-white">Loading...</div>
          </div>
        }>
          <MatchupExplorer tosses={tosses} games={games} teams={teams} />
        </Suspense>
      </div>
    </div>
  );
}
