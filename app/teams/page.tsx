import Link from 'next/link';
import type { Metadata } from 'next';
import { fetchTeams } from '@/lib/supabase-server';
import { SITE_URL } from '@/lib/config';
import Image from 'next/image';

export const revalidate = 86400;

export const metadata: Metadata = {
  title: 'All NFL Teams',
  description: 'Coin toss stats and history for every NFL team, organized by conference and division.',
  alternates: { canonical: `${SITE_URL}/teams` },
  openGraph: {
    title: 'All NFL Teams — NFLTossStats.com',
    description: 'Coin toss stats and history for every NFL team, organized by conference and division.',
    url: `${SITE_URL}/teams`,
    images: [{ url: `${SITE_URL}/opengraph-image` }],
  },
};

const DIVISION_ORDER = [
  ['AFC', 'East'], ['AFC', 'North'], ['AFC', 'South'], ['AFC', 'West'],
  ['NFC', 'East'], ['NFC', 'North'], ['NFC', 'South'], ['NFC', 'West'],
] as const;

export default async function TeamsPage() {
  const teams = (await fetchTeams()).filter(t => !t.defunct);

  return (
    <div className="min-h-screen bg-[#0a0e27]">
      <div className="max-w-4xl mx-auto px-4 md:px-6 py-10">
        <h1 className="text-4xl font-bold text-white mb-2">All NFL Teams</h1>
        <p className="text-gray-400 mb-10">
          Coin toss stats and history for every team, by conference and division.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8">
          {DIVISION_ORDER.map(([conference, division]) => {
            const divisionTeams = teams
              .filter(t => t.conference === conference && t.division === division)
              .sort((a, b) => a.name.localeCompare(b.name));

            if (divisionTeams.length === 0) return null;

            return (
              <div key={`${conference}-${division}`}>
                <h2
                  className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3"
                  style={{ fontFamily: 'var(--font-barlow), sans-serif' }}
                >
                  {conference} {division}
                </h2>
                <div className="space-y-1">
                  {divisionTeams.map(team => (
                    <Link
                      key={team.abbreviation}
                      href={`/team/${team.abbreviation}`}
                      className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[#1a1f3a] transition"
                    >
                      {team.logo_url && (
                        <Image width={24} height={24} src={team.logo_url} alt="" className="w-6 h-6 object-contain flex-shrink-0" />
                      )}
                      <span className="text-gray-300">{team.name}</span>
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
