import { Suspense } from 'react';
import type { Metadata } from 'next';
import { fetchDataset, fetchTeams } from '@/lib/supabase-server';
import SearchPageClient from '@/components/search/SearchPageClient';

// Revalidate cached page once per day, matching the team/article pages.
export const revalidate = 86400;

export const metadata: Metadata = {
  title: 'Search the Coin Toss Database',
  description: 'Ask any question about NFL coin toss history — by team, matchup, season range, or outcome.',
  alternates: { canonical: '/search' },
};

export default async function SearchPage() {
  // Full history in compact form (decoded in the browser for interactive filtering)
  const [data, teams] = await Promise.all([fetchDataset(), fetchTeams()]);

  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#0a0e27] flex items-center justify-center">
        <div className="text-xl text-white">Loading...</div>
      </div>
    }>
      <SearchPageClient data={data} teams={teams} />
    </Suspense>
  );
}
