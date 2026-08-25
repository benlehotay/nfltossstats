import { Suspense } from 'react';
import type { Metadata } from 'next';
import { fetchAllTosses, fetchAllGames, fetchTeams } from '@/lib/supabase-server';
import SearchPageClient from '@/components/search/SearchPageClient';

// Revalidate cached page once per day, matching the team/article pages.
export const revalidate = 86400;

export const metadata: Metadata = {
  title: 'Search — NFLTossStats.com',
  description: 'Ask any question about NFL coin toss history — by team, matchup, season range, or outcome.',
  alternates: { canonical: '/search' },
};

export default async function SearchPage() {
  const [tosses, games, teams] = await Promise.all([
    fetchAllTosses(),
    fetchAllGames(),
    fetchTeams(),
  ]);

  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#0a0e27] flex items-center justify-center">
        <div className="text-xl text-white">Loading...</div>
      </div>
    }>
      <SearchPageClient tosses={tosses} games={games} teams={teams} />
    </Suspense>
  );
}
