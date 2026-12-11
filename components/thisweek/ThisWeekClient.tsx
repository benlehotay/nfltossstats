'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { Toss, Game, Team } from '@/lib/types';
import { calculateTeamStats, calculateOpponentStatsForTeam } from '@/lib/calculations';
import { fetchLiveWeek, LiveMatchup } from '@/lib/espn';
import Image from 'next/image';

interface ThisWeekClientProps {
  tosses: Toss[];
  games: Game[];
  teams: Team[];
}

const REFRESH_INTERVAL_MS = 60_000;

export default function ThisWeekClient({ tosses, games, teams }: ThisWeekClientProps) {
  const [matchups, setMatchups] = useState<LiveMatchup[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;

    const load = async () => {
      try {
        const live = await fetchLiveWeek();
        if (!mounted.current) return;
        setMatchups(live);
        setError(null);
        setLastUpdated(new Date());
      } catch {
        // Keep whatever we already had (if anything) — a transient failure
        // shouldn't blank out live scores that were showing a moment ago.
        if (!mounted.current) return;
        setError('Live scores are temporarily unavailable.');
      }
    };

    load();
    const interval = setInterval(load, REFRESH_INTERVAL_MS);
    return () => {
      mounted.current = false;
      clearInterval(interval);
    };
  }, []);

  const getTeamData = useMemo(() => {
    const map = new Map(teams.map(t => [t.abbreviation, t]));
    return (abbr: string) => map.get(abbr);
  }, [teams]);

  const getGameForToss = useMemo(() => {
    const map = new Map(games.map(g => [String(g.game_id), g]));
    return (toss: Toss) => map.get(String(toss.game_id));
  }, [games]);

  // Explicit, fixed scope for every stat on this page — regular season +
  // postseason (matches the default filter used on Records/Analytics),
  // opening tosses only (excludes overtime). Without this, calculateTeamStats
  // silently includes preseason (it only excludes OT internally) while
  // calculateOpponentStatsForTeam silently includes OT (it only excludes
  // preseason... actually excludes nothing by game type) — two different,
  // undisclosed populations. Filtering once here up front makes both
  // functions operate on the exact same, statable population.
  const scopedTosses = useMemo(
    () => tosses.filter(t => t.game_type !== 'Preseason' && t.toss_type === 'Regular'),
    [tosses]
  );

  const teamStats = useMemo(
    () => calculateTeamStats(scopedTosses, games, getGameForToss),
    [scopedTosses, games, getGameForToss]
  );
  const teamStatsByAbbr = useMemo(
    () => new Map(teamStats.map(s => [s.abbr, s])),
    [teamStats]
  );

  // Head-to-head history for each of this week's matchups (home team's view)
  const headToHead = useMemo(() => {
    const byMatchup = new Map<string, ReturnType<typeof calculateOpponentStatsForTeam>[number] | undefined>();
    for (const m of matchups ?? []) {
      const key = `${m.homeTeam}|${m.awayTeam}`;
      if (!byMatchup.has(key)) {
        byMatchup.set(key, calculateOpponentStatsForTeam(scopedTosses, m.homeTeam, getGameForToss)
          .find(o => o.abbr === m.awayTeam));
      }
    }
    return byMatchup;
  }, [matchups, scopedTosses, getGameForToss]);

  return (
    <div className="min-h-screen bg-[#0a0e27]">
      <div className="max-w-[1400px] mx-auto px-4 md:px-6 py-8">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-4xl font-bold text-white">This Week</h1>
          {lastUpdated && (
            <span className="text-xs text-gray-500">
              Updated {lastUpdated.toLocaleTimeString()}
            </span>
          )}
        </div>
        <p className="text-gray-400 mb-1">
          Live scores from ESPN, with historical coin toss trends for every matchup.
        </p>
        <p className="text-xs text-gray-600 mb-6">
          Trends below cover regular season + postseason opening tosses only — preseason and overtime excluded.
        </p>

        {error && (
          <div className="bg-[#1a1f3a] border border-red-900/50 rounded-xl p-4 mb-6 text-sm text-red-400">
            {error}
          </div>
        )}

        {matchups === null && !error && (
          <div className="text-gray-500">Loading this week&rsquo;s matchups...</div>
        )}

        {matchups !== null && matchups.length === 0 && (
          <div className="text-gray-500">No NFL games scheduled right now.</div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {matchups?.map(m => {
            const homeTeam = getTeamData(m.homeTeam);
            const awayTeam = getTeamData(m.awayTeam);
            const homeStats = teamStatsByAbbr.get(m.homeTeam);
            const awayStats = teamStatsByAbbr.get(m.awayTeam);
            const h2h = headToHead.get(`${m.homeTeam}|${m.awayTeam}`);

            return (
              <div
                key={m.espnGameId}
                id={`game-${m.espnGameId}`}
                className="bg-[#1a1f3a] rounded-xl border border-gray-800 p-5 scroll-mt-20"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-4">
                    <TeamScoreBlock abbr={m.awayTeam} team={awayTeam} score={m.awayScore} />
                    <span className="text-gray-600 text-sm">@</span>
                    <TeamScoreBlock abbr={m.homeTeam} team={homeTeam} score={m.homeScore} />
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-gray-500">{m.gameType} · Wk {m.week}</div>
                    <div className="text-xs font-semibold text-gray-300">{m.statusDetail}</div>
                  </div>
                </div>

                <div className="space-y-1 pt-3 border-t border-gray-800 text-sm">
                  <TeamTrendLine abbr={m.awayTeam} stats={awayStats} />
                  <TeamTrendLine abbr={m.homeTeam} stats={homeStats} />
                  {h2h && h2h.totalTosses > 0 && (
                    <H2HBar
                      awayAbbr={m.awayTeam}
                      awayTeam={awayTeam}
                      awayWins={h2h.tossWins}
                      homeAbbr={m.homeTeam}
                      homeTeam={homeTeam}
                      homeWins={h2h.totalTosses - h2h.tossWins}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function TeamScoreBlock({ abbr, team, score }: { abbr: string; team: Team | undefined; score: number | null }) {
  return (
    <Link href={`/team/${abbr}`} className="flex items-center gap-2 hover:opacity-80 transition">
      {team?.logo_url && <Image width={32} height={32} src={team.logo_url} alt={abbr} className="w-8 h-8 object-contain" />}
      <span className="text-white font-bold">{abbr}</span>
      {score !== null && <span className="text-gray-300 tabular-nums">{score}</span>}
    </Link>
  );
}

function H2HBar({
  awayAbbr,
  awayTeam,
  awayWins,
  homeAbbr,
  homeTeam,
  homeWins,
}: {
  awayAbbr: string;
  awayTeam: Team | undefined;
  awayWins: number;
  homeAbbr: string;
  homeTeam: Team | undefined;
  homeWins: number;
}) {
  const total = awayWins + homeWins;
  if (total === 0) return null;

  const awayPct = Math.round((awayWins / total) * 100);
  const homePct = 100 - awayPct;
  const awayColor = awayTeam?.primary_color || '#3b82f6';
  const homeColor = homeTeam?.primary_color || '#ef4444';

  return (
    <div className="pt-1">
      <div className="text-[11px] text-gray-500 mb-1">
        H2H coin toss — {total} meeting{total === 1 ? '' : 's'}
      </div>
      <div className="flex h-2 rounded-full overflow-hidden bg-gray-800">
        {awayWins > 0 && <div style={{ width: `${awayPct}%`, backgroundColor: awayColor }} />}
        {homeWins > 0 && <div style={{ width: `${homePct}%`, backgroundColor: homeColor }} />}
      </div>
      <div className="flex justify-between text-[11px] text-gray-400 mt-1">
        <span><span className="font-semibold text-white">{awayAbbr}</span> {awayPct}% ({awayWins})</span>
        <span><span className="font-semibold text-white">{homeAbbr}</span> {homePct}% ({homeWins})</span>
      </div>
    </div>
  );
}

function TeamTrendLine({
  abbr,
  stats,
}: {
  abbr: string;
  stats: { tossWinPct: number; deferPct: number; currentStreak: number } | undefined;
}) {
  if (!stats) {
    return (
      <div className="text-gray-500">
        <span className="text-white font-bold">{abbr}</span>: no coin toss history yet
      </div>
    );
  }

  const streakLabel = stats.currentStreak > 0 ? `W${stats.currentStreak}` : stats.currentStreak < 0 ? `L${Math.abs(stats.currentStreak)}` : '—';
  const streakColor = stats.currentStreak > 0 ? 'text-green-400' : stats.currentStreak < 0 ? 'text-red-400' : 'text-gray-300';

  return (
    <div className="text-gray-400">
      <span className="text-white font-bold">{abbr}</span>: {stats.tossWinPct}% toss wins ·{' '}
      {stats.deferPct}% defer · <span className={`font-semibold ${streakColor}`}>{streakLabel}</span>
    </div>
  );
}
