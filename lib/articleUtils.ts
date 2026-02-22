import { Team } from './types';
import { TossLite, GameLite, PostseasonToss } from './supabase-server';
import { TeamRankEntry, computeTeamRankings } from './teamSummary';

// ── Shared helpers ────────────────────────────────────────────────────────────

export function deriveFirstSeason(tosses: { season: number }[]): number {
  if (tosses.length === 0) return 2010;
  return Math.min(...tosses.map(t => t.season));
}

// ── Article 2: Does Winning the Coin Toss Matter? ────────────────────────────

export interface CorrelationResult {
  totalGames: number;
  tossWinRate: number;        // % of toss winners who also won the game
  tossWinAndGameWin: number;
  tossLoseAndGameWin: number;
  bySeasonRate: { season: number; rate: number; n: number }[];
}

export function computeCorrelation(tosses: TossLite[], games: GameLite[]): CorrelationResult {
  const gameMap = new Map(games.map(g => [String(g.game_id), g]));

  // Regular season opening tosses only
  const rsRegular = tosses.filter(
    t => t.toss_type === 'Regular' && t.game_type === 'Regular Season'
  );

  // Only decisive games with score data
  const scored = rsRegular.filter(t => {
    const g = gameMap.get(String(t.game_id));
    return g && g.home_score != null && g.away_score != null && g.home_score !== g.away_score;
  });

  let tossWinAndGameWin = 0;
  let tossLoseAndGameWin = 0;
  const bySeason: Record<number, { wins: number; total: number }> = {};

  scored.forEach(t => {
    const g = gameMap.get(String(t.game_id))!;
    const gameWinner =
      (g.home_score ?? 0) > (g.away_score ?? 0) ? g.home_team : g.away_team;
    const tossWinnerWonGame = t.winner === gameWinner;

    if (tossWinnerWonGame) tossWinAndGameWin++;
    else tossLoseAndGameWin++;

    if (!bySeason[t.season]) bySeason[t.season] = { wins: 0, total: 0 };
    bySeason[t.season].total++;
    if (tossWinnerWonGame) bySeason[t.season].wins++;
  });

  const bySeasonRate = Object.entries(bySeason)
    .map(([season, { wins, total }]) => ({
      season: Number(season),
      rate: total > 0 ? Math.round((wins / total) * 100) : 50,
      n: total,
    }))
    .sort((a, b) => a.season - b.season);

  return {
    totalGames: scored.length,
    tossWinRate:
      scored.length > 0
        ? Math.round((tossWinAndGameWin / scored.length) * 100)
        : 50,
    tossWinAndGameWin,
    tossLoseAndGameWin,
    bySeasonRate,
  };
}

// ── Article 3: Streak Leaderboard ────────────────────────────────────────────

export interface ActiveStreak {
  team: Team;
  streak: number;
  direction: 'W' | 'L';
  lastSeason: number;
  lastWeek: number;
}

export function computeActiveStreaks(tosses: TossLite[], teams: Team[]): ActiveStreak[] {
  const activeTeams = teams.filter(t => !t.defunct);
  const activeSet = new Set(activeTeams.map(t => t.abbreviation));

  // All tosses (Regular + OT) sorted chronologically — mirrors calculateTeamStats exactly:
  // primary sort by game_date, fallback to season/week, then Regular before OT for same game.
  const sorted = [...tosses].sort((a, b) => {
    if (a.game_date && b.game_date) {
      const d = new Date(a.game_date).getTime() - new Date(b.game_date).getTime();
      if (d !== 0) return d;
    } else if (a.season !== b.season) {
      return a.season - b.season;
    } else if (a.week !== b.week) {
      return a.week - b.week;
    }
    // Same date — put Regular before OT for the same game
    const sameGame =
      a.game_date === b.game_date &&
      ((a.winner === b.winner && a.loser === b.loser) ||
        (a.winner === b.loser && a.loser === b.winner));
    if (sameGame) {
      if (a.toss_type === 'Regular' && b.toss_type === 'Overtime') return -1;
      if (a.toss_type === 'Overtime' && b.toss_type === 'Regular') return 1;
    }
    return 0;
  });

  const teamTossMap: Record<string, TossLite[]> = {};
  activeTeams.forEach(t => { teamTossMap[t.abbreviation] = []; });

  sorted.forEach(toss => {
    if (activeSet.has(toss.winner)) teamTossMap[toss.winner].push(toss);
    if (activeSet.has(toss.loser)) teamTossMap[toss.loser].push(toss);
  });

  const results: ActiveStreak[] = [];

  activeTeams.forEach(team => {
    const list = teamTossMap[team.abbreviation];
    if (list.length === 0) return;

    const reversed = [...list].reverse();
    let winStreak = 0;
    let lossStreak = 0;

    for (const toss of reversed) {
      if (toss.winner === team.abbreviation) {
        winStreak++;
        if (lossStreak > 0) break;
      } else {
        lossStreak++;
        if (winStreak > 0) break;
      }
    }

    const last = reversed[0];
    const lastWon = last.winner === team.abbreviation;
    results.push({
      team,
      streak: lastWon ? winStreak : lossStreak,
      direction: lastWon ? 'W' : 'L',
      lastSeason: last.season,
      lastWeek: last.week,
    });
  });

  return results.sort((a, b) => Math.abs(b.streak) - Math.abs(a.streak));
}

// ── Article 4: Season Report ──────────────────────────────────────────────────

export interface SeasonReportData {
  currentSeason: number;
  firstSeason: number;
  totalTosses: number;
  deferRate: number;
  byTeam: TeamRankEntry[];
  byWeekDeferRate: { week: number; deferRate: number; n: number }[];
}

export function computeSeasonReport(allTosses: TossLite[], teams: Team[]): SeasonReportData {
  if (allTosses.length === 0) {
    return {
      currentSeason: 0,
      firstSeason: 0,
      totalTosses: 0,
      deferRate: 0,
      byTeam: [],
      byWeekDeferRate: [],
    };
  }

  const currentSeason = Math.max(...allTosses.map(t => t.season));
  const firstSeason = Math.min(...allTosses.map(t => t.season));

  const seasonTosses = allTosses.filter(
    t => t.season === currentSeason && t.toss_type === 'Regular'
  );

  const deferCount = seasonTosses.filter(t => t.winner_choice === 'Defer').length;
  const deferRate =
    seasonTosses.length > 0
      ? Math.round((deferCount / seasonTosses.length) * 100)
      : 0;

  // Per-team rankings for current season only
  const byTeam = computeTeamRankings(
    seasonTosses.map(t => ({
      winner: t.winner,
      loser: t.loser,
      winner_choice: t.winner_choice,
      toss_type: t.toss_type,
    })),
    teams
  );

  // Week-by-week defer rate
  const byWeekMap: Record<number, { defers: number; total: number }> = {};
  seasonTosses.forEach(t => {
    if (!byWeekMap[t.week]) byWeekMap[t.week] = { defers: 0, total: 0 };
    byWeekMap[t.week].total++;
    if (t.winner_choice === 'Defer') byWeekMap[t.week].defers++;
  });

  const byWeekDeferRate = Object.entries(byWeekMap)
    .map(([week, { defers, total }]) => ({
      week: Number(week),
      deferRate: total > 0 ? Math.round((defers / total) * 100) : 0,
      n: total,
    }))
    .sort((a, b) => a.week - b.week);

  return { currentSeason, firstSeason, totalTosses: seasonTosses.length, deferRate, byTeam, byWeekDeferRate };
}

// ── Article 5: Defer Strategy ─────────────────────────────────────────────────

export interface DeferTrendsData {
  byYear: { season: number; deferRate: number; n: number }[];
  firstSeason: number;
  latestSeason: number;
  firstSeasonDeferRate: number;
  latestSeasonDeferRate: number;
}

export function computeDeferTrends(tosses: TossLite[]): DeferTrendsData {
  const regular = tosses.filter(t => t.toss_type === 'Regular');

  const bySeason: Record<number, { defers: number; total: number }> = {};
  regular.forEach(t => {
    if (!bySeason[t.season]) bySeason[t.season] = { defers: 0, total: 0 };
    bySeason[t.season].total++;
    if (t.winner_choice === 'Defer') bySeason[t.season].defers++;
  });

  const byYear = Object.entries(bySeason)
    .map(([season, { defers, total }]) => ({
      season: Number(season),
      deferRate: total > 0 ? Math.round((defers / total) * 100) : 0,
      n: total,
    }))
    .sort((a, b) => a.season - b.season);

  const seasons = byYear.map(y => y.season);
  const firstSeason = seasons.length > 0 ? Math.min(...seasons) : 0;
  const latestSeason = seasons.length > 0 ? Math.max(...seasons) : 0;

  return {
    byYear,
    firstSeason,
    latestSeason,
    firstSeasonDeferRate: byYear.find(y => y.season === firstSeason)?.deferRate ?? 0,
    latestSeasonDeferRate: byYear.find(y => y.season === latestSeason)?.deferRate ?? 0,
  };
}

// ── Article 6: Super Bowl History ─────────────────────────────────────────────

export interface SuperBowlResult {
  season: number;
  tossWinner: string;
  tossWinnerName: string;
  tossWinnerLogo: string;
  choice: string;
  gameWinner: string;
  gameWinnerName: string;
  gameWinnerLogo: string;
  tossWinnerWonGame: boolean;
  round_name: string;
}

export function filterSuperBowls(
  postseasonTosses: PostseasonToss[],
  games: GameLite[],
  teams: Team[]
): SuperBowlResult[] {
  const teamMap = new Map(teams.map(t => [t.abbreviation, t]));
  const gameMap = new Map(games.map(g => [String(g.game_id), g]));

  // Filter to Regular (opening) tosses — prefer round_name match, fallback to max week
  let candidates = postseasonTosses.filter(
    t =>
      t.toss_type === 'Regular' &&
      t.round_name != null &&
      t.round_name.toLowerCase().includes('super bowl')
  );

  if (candidates.length === 0) {
    // Fallback: highest-week Regular postseason toss per season
    const bySeasonMax: Record<number, number> = {};
    postseasonTosses
      .filter(t => t.toss_type === 'Regular')
      .forEach(t => {
        if (bySeasonMax[t.season] == null || t.week > bySeasonMax[t.season]) {
          bySeasonMax[t.season] = t.week;
        }
      });
    candidates = postseasonTosses.filter(
      t => t.toss_type === 'Regular' && t.week === bySeasonMax[t.season]
    );
  }

  return candidates
    .map(t => {
      const tossTeam = teamMap.get(t.winner);
      const g = gameMap.get(String(t.game_id));
      let gameWinnerAbbr = '';
      if (g && g.home_score != null && g.away_score != null) {
        gameWinnerAbbr =
          (g.home_score ?? 0) > (g.away_score ?? 0) ? g.home_team : g.away_team;
      }
      const gameTeam = teamMap.get(gameWinnerAbbr);

      return {
        season: t.season,
        tossWinner: t.winner,
        tossWinnerName: tossTeam ? tossTeam.name : t.winner,
        tossWinnerLogo: tossTeam?.logo_url ?? '',
        choice: t.winner_choice,
        gameWinner: gameWinnerAbbr,
        gameWinnerName: gameTeam ? gameTeam.name : gameWinnerAbbr,
        gameWinnerLogo: gameTeam?.logo_url ?? '',
        tossWinnerWonGame: !!gameWinnerAbbr && t.winner === gameWinnerAbbr,
        round_name: t.round_name ?? 'Super Bowl',
      };
    })
    .sort((a, b) => b.season - a.season);
}
