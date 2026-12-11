import { fetchDataset, fetchTeams } from '@/lib/supabase-server';
import RecordsView from '@/components/records/RecordsView';

// Revalidate cached page once per day, matching the team/article pages.
export const revalidate = 86400;

export default async function RecordsPage() {
  // Full history in compact form (decoded in the browser for interactive filtering)
  const [data, teams] = await Promise.all([fetchDataset(), fetchTeams()]);

  return (
    <div className="min-h-screen bg-[#0a0e27]">
      <div className="max-w-[1600px] mx-auto px-4 md:px-6 py-8">
        <h1 className="text-4xl font-bold text-white mb-8">Records & Streaks</h1>
        <RecordsView data={data} teams={teams} />
      </div>
    </div>
  );
}
