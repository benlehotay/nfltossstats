import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SITE_URL } from '@/lib/config';
import { fetchAllData, fetchTeams } from '@/lib/supabase-server';

// Articles read the shared, cached dataset. Oldest-first matches the order the
// article helpers were written against; the Super Bowl list wants newest first.
async function tossesOldestFirst() {
  const { tosses } = await fetchAllData();
  return [...tosses].reverse();
}
import { maxSeason, minSeason } from '@/lib/tossUtils';
import {
  deriveFirstSeason,
  computeCorrelation,
  computeActiveStreaks,
  computeSeasonReport,
  computeDeferTrends,
  filterSuperBowls,
} from '@/lib/articleUtils';
import { computeTeamRankings } from '@/lib/teamSummary';
import ArticleShell from './ArticleShell';
import WinRateRankings from '@/components/articles/WinRateRankings';
import CoinTossMatter from '@/components/articles/CoinTossMatter';
import StreaksLeaderboard from '@/components/articles/StreaksLeaderboard';
import SeasonReport from '@/components/articles/SeasonReport';
import DeferStrategy from '@/components/articles/DeferStrategy';
import SuperBowlHistory from '@/components/articles/SuperBowlHistory';

export const revalidate = 86400;

const SLUGS = [
  'coin-toss-win-rate-rankings',
  'does-winning-nfl-coin-toss-matter',
  'nfl-coin-toss-streaks',
  'nfl-coin-toss-season-report',
  'nfl-coin-toss-defer-strategy',
  'super-bowl-coin-toss-history',
] as const;

type Slug = (typeof SLUGS)[number];

export function generateStaticParams() {
  return SLUGS.map(slug => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  const base = SITE_URL;

  // Article 4 needs currentSeason for a dynamic title
  if (slug === 'nfl-coin-toss-season-report') {
    const allTosses = await tossesOldestFirst();
    const currentSeason = maxSeason(allTosses);
    const title = `${currentSeason} NFL Coin Toss Season Report`;
    const description = `Coin toss win rates, defer rates, and week-by-week breakdowns for every NFL team in the ${currentSeason} season.`;
    return {
      title,
      description,
      keywords: [`${currentSeason} nfl coin toss stats`, 'nfl coin toss season', 'coin toss win rate 2025'],
      alternates: { canonical: `${base}/articles/${slug}` },
      openGraph: { title, description, url: `${base}/articles/${slug}` },
    };
  }

  const metaMap: Record<string, Metadata> = {
    'coin-toss-win-rate-rankings': {
      title: 'Which NFL Team Wins the Most Coin Tosses?',
      description:
        'Complete NFL coin toss win rate rankings for all 32 teams. Win-loss records, percentages, and historical trends from the full dataset.',
      keywords: ['nfl coin toss win rate by team', 'nfl coin toss rankings', 'which nfl team wins the most coin tosses'],
      alternates: { canonical: `${base}/articles/${slug}` },
      openGraph: {
        title: 'Which NFL Team Wins the Most Coin Tosses?',
        description: 'Complete NFL coin toss win rate rankings for all 32 teams.',
        url: `${base}/articles/${slug}`,
      },
    },
    'does-winning-nfl-coin-toss-matter': {
      title: 'Does Winning the NFL Coin Toss Actually Matter?',
      description:
        'Data-driven analysis of the NFL coin toss: does winning the toss translate to winning the game? We checked every regular-season result.',
      keywords: ['does coin toss matter nfl', 'nfl coin toss game outcome', 'coin toss advantage nfl'],
      alternates: { canonical: `${base}/articles/${slug}` },
      openGraph: {
        title: 'Does Winning the NFL Coin Toss Actually Matter?',
        description: 'Does winning the toss translate to winning the game? We checked every result.',
        url: `${base}/articles/${slug}`,
      },
    },
    'nfl-coin-toss-streaks': {
      title: 'NFL Coin Toss Streaks: Who\'s Hot, Who\'s Not',
      description:
        'Live NFL coin toss streak leaderboard. See which teams are on the longest active winning and losing streaks right now.',
      keywords: ['nfl coin toss streak 2025', 'nfl coin toss winning streak', 'coin toss streak leaderboard'],
      alternates: { canonical: `${base}/articles/${slug}` },
      openGraph: {
        title: 'NFL Coin Toss Streaks: Who\'s Hot, Who\'s Not',
        description: 'Live NFL coin toss streak leaderboard — updated after every game.',
        url: `${base}/articles/${slug}`,
      },
    },
    'nfl-coin-toss-defer-strategy': {
      title: 'NFL Teams That Always Defer — And Why It Matters',
      description:
        'How NFL defer strategy has evolved since the modern era. Which teams defer most, which teams still receive, and the league-wide trend by season.',
      keywords: ['nfl coin toss defer strategy', 'nfl defer rate', 'coin toss defer receive nfl'],
      alternates: { canonical: `${base}/articles/${slug}` },
      openGraph: {
        title: 'NFL Teams That Always Defer — And Why It Matters',
        description: 'How NFL defer strategy has shifted — and which teams lead the trend.',
        url: `${base}/articles/${slug}`,
      },
    },
    'super-bowl-coin-toss-history': {
      title: 'Super Bowl Coin Toss History — Every Result',
      description:
        'Every Super Bowl coin toss result: who won the toss, what they chose, and whether the toss winner went on to win the championship.',
      keywords: ['super bowl coin toss history', 'super bowl coin toss results', 'super bowl coin toss winner'],
      alternates: { canonical: `${base}/articles/${slug}` },
      openGraph: {
        title: 'Super Bowl Coin Toss History — Every Result',
        description: 'Every Super Bowl coin toss: winner, choice, and game outcome.',
        url: `${base}/articles/${slug}`,
      },
    },
  };

  return metaMap[slug] ?? { title: 'NFL Coin Toss Analysis | NFLTossStats.com' };
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  if (!SLUGS.includes(slug as Slug)) notFound();

  // ── Article 1: Win Rate Rankings ──────────────────────────────────────────
  if (slug === 'coin-toss-win-rate-rankings') {
    const [rankingTosses, teams] = await Promise.all([
      tossesOldestFirst(),
      fetchTeams(),
    ]);
    const rankings = computeTeamRankings(rankingTosses, teams);
    const firstSeason = minSeason(rankingTosses);

    return (
      <ArticleShell slug={slug} title="Which NFL Team Wins the Most Coin Tosses?" firstSeason={firstSeason}>
        <WinRateRankings rankings={rankings} firstSeason={firstSeason} />
      </ArticleShell>
    );
  }

  // ── Article 2: Does the Coin Toss Matter? ─────────────────────────────────
  if (slug === 'does-winning-nfl-coin-toss-matter') {
    const [allTosses, { games: allGames }] = await Promise.all([
      tossesOldestFirst(),
      fetchAllData(),
    ]);
    const firstSeason = deriveFirstSeason(allTosses);
    const correlation = computeCorrelation(allTosses, allGames);

    return (
      <ArticleShell slug={slug} title="Does Winning the NFL Coin Toss Actually Matter?" firstSeason={firstSeason}>
        <CoinTossMatter correlation={correlation} firstSeason={firstSeason} />
      </ArticleShell>
    );
  }

  // ── Article 3: Streak Leaderboard ─────────────────────────────────────────
  if (slug === 'nfl-coin-toss-streaks') {
    const [allTosses, teams] = await Promise.all([
      tossesOldestFirst(),
      fetchTeams(),
    ]);
    const firstSeason = deriveFirstSeason(allTosses);
    const streaks = computeActiveStreaks(allTosses, teams);

    return (
      <ArticleShell slug={slug} title="NFL Coin Toss Streaks: Who's Hot, Who's Not" firstSeason={firstSeason}>
        <StreaksLeaderboard streaks={streaks} />
      </ArticleShell>
    );
  }

  // ── Article 4: Season Report ───────────────────────────────────────────────
  if (slug === 'nfl-coin-toss-season-report') {
    const [allTosses, teams] = await Promise.all([
      tossesOldestFirst(),
      fetchTeams(),
    ]);
    const report = computeSeasonReport(allTosses, teams);

    return (
      <ArticleShell
        slug={slug}
        title={`${report.currentSeason} NFL Coin Toss Season Report`}
        firstSeason={report.firstSeason}
      >
        <SeasonReport report={report} />
      </ArticleShell>
    );
  }

  // ── Article 5: Defer Strategy ─────────────────────────────────────────────
  if (slug === 'nfl-coin-toss-defer-strategy') {
    const [allTosses, teams] = await Promise.all([
      tossesOldestFirst(),
      fetchTeams(),
    ]);
    const rankings = computeTeamRankings(allTosses, teams);
    const deferTrends = computeDeferTrends(allTosses);

    return (
      <ArticleShell slug={slug} title="NFL Teams That Always Defer — And Why It Matters" firstSeason={deferTrends.firstSeason}>
        <DeferStrategy rankings={rankings} deferTrends={deferTrends} />
      </ArticleShell>
    );
  }

  // ── Article 6: Super Bowl History ─────────────────────────────────────────
  if (slug === 'super-bowl-coin-toss-history') {
    const [{ tosses, games: allGames }, teams] = await Promise.all([
      fetchAllData(),
      fetchTeams(),
    ]);
    const postseasonTosses = tosses.filter(t => t.game_type === 'Postseason');
    const firstSeason = deriveFirstSeason(postseasonTosses);
    const superBowls = filterSuperBowls(postseasonTosses, allGames, teams);

    return (
      <ArticleShell slug={slug} title="Super Bowl Coin Toss History — Every Result" firstSeason={firstSeason}>
        <SuperBowlHistory superBowls={superBowls} firstSeason={firstSeason} />
      </ArticleShell>
    );
  }

  notFound();
}
