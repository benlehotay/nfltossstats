'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Team } from '@/lib/types';
import { TeamRankEntry, ordinal } from '@/lib/teamSummary';
import RankingsModal from './RankingsModal';

interface TeamSummaryProps {
  team: Team;
  teamRanking: TeamRankEntry;
  /** All active teams, sorted by win rate rank */
  rankings: TeamRankEntry[];
  firstSeason: number;
  currentStreak: number;
}

export default function TeamSummary({
  team,
  teamRanking,
  rankings,
  firstSeason,
  currentStreak,
}: TeamSummaryProps) {
  const [modal, setModal] = useState<'winRate' | 'deferRate' | null>(null);

  const count = rankings.length;
  const leagueAvgDefer = Math.round(
    rankings.reduce((s, r) => s + r.deferRate, 0) / count
  );

  // Win rate rank description
  const { winRateRank, winRate, tossWins, totalTosses, deferRate, deferRateRank } = teamRanking;
  const rankLabel =
    winRateRank === 1
      ? 'the highest win rate in the NFL'
      : winRateRank === count
      ? 'the lowest win rate in the NFL'
      : `ranking ${ordinal(winRateRank)} out of ${count} NFL teams`;

  // Defer rate comparison to league average
  const deferDiff = deferRate - leagueAvgDefer;
  const deferComparison =
    deferDiff > 15 ? 'well above'
    : deferDiff > 5 ? 'above'
    : deferDiff < -15 ? 'well below'
    : deferDiff < -5 ? 'below'
    : 'near';

  // Defer rate rank label
  const deferRankLabel = `ranking ${ordinal(deferRateRank)} leaguewide`;

  // Streak line — only show if notable (4+)
  const streakMagnitude = Math.abs(currentStreak);
  const streakLine =
    streakMagnitude >= 4
      ? ` They have ${currentStreak > 0 ? 'won' : 'lost'} ${streakMagnitude} consecutive coin tosses.`
      : '';

  // Pre-sorted rankings for each modal
  const byWinRate = [...rankings].sort((a, b) => a.winRateRank - b.winRateRank);
  const byDeferRate = [...rankings].sort((a, b) => a.deferRateRank - b.deferRateRank);

  return (
    <>
      <div className="bg-[#0f172a] border border-gray-800/50 rounded-xl p-4 md:p-5">
        <p className="text-sm sm:text-base text-gray-300 leading-relaxed">
          The {team.name} have won{' '}
          <strong className="text-white">{winRate}%</strong> of their opening
          coin tosses since {firstSeason}{' '}
          ({tossWins}–{totalTosses - tossWins} all-time),{' '}
          <button
            onClick={() => setModal('winRate')}
            className="text-blue-400 hover:text-blue-300 underline underline-offset-2 transition-colors cursor-pointer"
          >
            {rankLabel}
          </button>
          . When winning the opening toss, they choose to defer{' '}
          <button
            onClick={() => setModal('deferRate')}
            className="text-blue-400 hover:text-blue-300 underline underline-offset-2 transition-colors cursor-pointer"
          >
            {deferRate}% of the time ({deferRankLabel})
          </button>
          {' '}— {deferComparison} the league average of {leagueAvgDefer}%.
          {streakLine}
        </p>
        <p className="text-[11px] text-gray-600 mt-2.5">
          Opening coin tosses only · Regular Season &amp; Postseason · Since {firstSeason}
        </p>
        <div className="mt-3 pt-3 border-t border-gray-800/40 flex flex-wrap gap-x-4 gap-y-1">
          <Link href="/articles/coin-toss-win-rate-rankings" className="text-[11px] text-gray-600 hover:text-blue-400 transition-colors">Win Rate Rankings →</Link>
          <Link href="/articles/nfl-coin-toss-defer-strategy" className="text-[11px] text-gray-600 hover:text-blue-400 transition-colors">Defer Strategy →</Link>
          <Link href="/articles/nfl-coin-toss-streaks" className="text-[11px] text-gray-600 hover:text-blue-400 transition-colors">Streak Leaderboard →</Link>
        </div>
      </div>

      <RankingsModal
        isOpen={modal === 'winRate'}
        onClose={() => setModal(null)}
        title="Coin Toss Win Rate Rankings"
        subtitle={`All ${count} NFL Teams · Since ${firstSeason}`}
        rankings={byWinRate}
        currentTeam={teamRanking.abbr}
        getValue={(r) => r.winRate}
        formatValue={(r) => `${r.winRate}%`}
      />

      <RankingsModal
        isOpen={modal === 'deferRate'}
        onClose={() => setModal(null)}
        title="Defer Rate Rankings"
        subtitle={`Opening toss wins · All ${count} NFL Teams · Since ${firstSeason}`}
        rankings={byDeferRate}
        currentTeam={teamRanking.abbr}
        getValue={(r) => r.deferRate}
        formatValue={(r) => `${r.deferRate}%`}
      />
    </>
  );
}
