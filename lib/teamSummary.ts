import { Team } from './types';
import { deferRatePct, DEFER_RULE_SEASON } from './tossUtils';

// Minimal toss shape needed for ranking computation
export interface RankingToss {
  season: number;
  winner: string;
  loser: string;
  winner_choice: string;
  toss_type: string;
}

export interface TeamRankEntry {
  abbr: string;
  name: string;
  city: string;
  logo_url: string;
  totalTosses: number;   // Regular tosses only (consistent with calculateTeamStats)
  tossWins: number;      // Regular toss wins only
  winRate: number;       // 0–100
  deferCount: number;
  deferRate: number;     // 0–100, denominator = Regular toss wins (consistent with site-wide fix)
  winRateRank: number;   // 1 = best
  deferRateRank: number; // 1 = highest defer rate
}

export function ordinal(n: number): string {
  const mod100 = n % 100;
  const mod10 = n % 10;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  if (mod10 === 1) return `${n}st`;
  if (mod10 === 2) return `${n}nd`;
  if (mod10 === 3) return `${n}rd`;
  return `${n}th`;
}

export function computeTeamRankings(tosses: RankingToss[], teams: Team[]): TeamRankEntry[] {
  // Aggregate per team — Regular tosses only, matching calculateTeamStats behavior
  const map: Record<string, { totalTosses: number; tossWins: number; deferCount: number; deferEligibleWins: number }> = {};

  const activeTeams = teams.filter(t => !t.defunct);
  activeTeams.forEach(t => {
    map[t.abbreviation] = { totalTosses: 0, tossWins: 0, deferCount: 0, deferEligibleWins: 0 };
  });

  tosses.forEach(({ season, winner, loser, winner_choice, toss_type }) => {
    if (toss_type !== 'Regular') return;
    if (map[winner] !== undefined) {
      map[winner].totalTosses++;
      map[winner].tossWins++;
      if (season >= DEFER_RULE_SEASON) map[winner].deferEligibleWins++;
      if (winner_choice === 'Defer') map[winner].deferCount++;
    }
    if (map[loser] !== undefined) {
      map[loser].totalTosses++;
    }
  });

  // Build entries for teams that have data
  const entries = activeTeams
    .filter(t => (map[t.abbreviation]?.totalTosses ?? 0) > 0)
    .map(t => {
      const { totalTosses, tossWins, deferCount, deferEligibleWins } = map[t.abbreviation];
      return {
        abbr: t.abbreviation,
        name: t.name,
        city: t.city,
        logo_url: t.logo_url,
        totalTosses,
        tossWins,
        winRate: Math.round((tossWins / totalTosses) * 100),
        deferCount,
        deferRate: deferRatePct(deferCount, deferEligibleWins),
        winRateRank: 0,
        deferRateRank: 0,
      };
    });

  // Assign ranks — secondary sort by raw win count for tiebreaking
  const byWinRate = [...entries].sort((a, b) => b.winRate - a.winRate || b.tossWins - a.tossWins);
  const byDeferRate = [...entries].sort((a, b) => b.deferRate - a.deferRate || b.deferCount - a.deferCount);

  const winRateRankMap = new Map(byWinRate.map((e, i) => [e.abbr, i + 1]));
  const deferRateRankMap = new Map(byDeferRate.map((e, i) => [e.abbr, i + 1]));

  return entries.map(e => ({
    ...e,
    winRateRank: winRateRankMap.get(e.abbr) ?? 0,
    deferRateRank: deferRateRankMap.get(e.abbr) ?? 0,
  }));
}
