import Link from 'next/link';
import type { Metadata } from 'next';
import { fetchAllData, fetchTeamData, fetchTeams } from '@/lib/supabase-server';
import { SITE_URL } from '@/lib/config';
import { calculateTeamStats } from '@/lib/calculations';
import { computeTeamRankings } from '@/lib/teamSummary';
import TeamPageClient from './TeamPageClient';
import TeamRelatedLinks from '@/components/team/TeamRelatedLinks';

// Revalidate cached pages once per day
export const revalidate = 86400;

// Pre-build static pages for all teams at deploy time.
export async function generateStaticParams() {
  const teams = await fetchTeams();
  return teams.map(t => ({ abbreviation: t.abbreviation }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ abbreviation: string }> }
): Promise<Metadata> {
  const { abbreviation } = await params;
  const abbr = abbreviation.toUpperCase();
  const teams = await fetchTeams(); // deduplicated by Next.js fetch cache
  const team = teams.find(t => t.abbreviation === abbr);

  if (!team) return { title: 'Team Not Found' };

  const title = `${team.name} Coin Toss Stats`;
  const description = `Complete NFL coin toss history for the ${team.name}. Win rates, defer trends, active streaks, and season-by-season breakdowns.`;

  return {
    title,
    description,
    alternates: { canonical: `/team/${abbr}` },
    openGraph: { title, description, url: `/team/${abbr}` },
  };
}

export default async function TeamPage(
  { params }: { params: Promise<{ abbreviation: string }> }
) {
  const { abbreviation } = await params;
  const abbr = abbreviation.toUpperCase();

  // Team-scoped slice for the page + the full set (server-side only) for rankings
  const [{ tosses, games }, teams, { tosses: rankingTosses }] = await Promise.all([
    fetchTeamData(abbr),
    fetchTeams(),
    fetchAllData(),
  ]);

  const team = teams.find(t => t.abbreviation === abbr);

  if (!team) {
    return (
      <div className="min-h-screen bg-[#0a0e27] flex items-center justify-center">
        <div className="text-center">
          <div className="text-4xl font-bold text-gray-500 mb-4">Team Not Found</div>
          <p className="text-gray-400 mb-6">
            &ldquo;{abbr}&rdquo; is not a valid team abbreviation.
          </p>
          <Link
            href="/analytics"
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            Back to Analytics
          </Link>
        </div>
      </div>
    );
  }

  // Compute all-team rankings from the minimal dataset
  const rankings = computeTeamRankings(rankingTosses, teams);
  const teamRanking = rankings.find(r => r.abbr === abbr);

  // Compute this team's current streak using existing calculation logic
  const teamStats = calculateTeamStats(tosses, [], () => undefined);
  const teamStat = teamStats.find(s => s.abbr === abbr);
  const currentStreak = teamStat?.currentStreak ?? 0;

  // First season in the database for this team
  const regularTosses = tosses.filter(t => t.toss_type === 'Regular');
  const firstSeason = regularTosses.length > 0
    ? Math.min(...regularTosses.map(t => t.season))
    : 2009;

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'NFL Toss Stats', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: `${team.name} Coin Toss Stats`, item: `${SITE_URL}/team/${abbr}` },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <TeamPageClient
        abbr={abbr}
        tosses={tosses}
        games={games}
        teams={teams}
        rankings={rankings}
        teamRanking={teamRanking ?? null}
        currentStreak={currentStreak}
        firstSeason={firstSeason}
      />
      <TeamRelatedLinks team={team} teams={teams} tosses={tosses} />
    </>
  );
}
