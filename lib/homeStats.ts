import { Toss, Game, Team } from './types';
import { compareTossesChronologically, DEFER_RULE_SEASON, gameWinner } from './tossUtils';

/**
 * Headline numbers for the homepage. Computed on the server so the homepage
 * ships these few values instead of the entire toss/game history.
 */
export function computeHomeStats(tosses: Toss[], games: Game[], teams: Team[]) {
  if (tosses.length === 0 || games.length === 0) return null;

  const gameMap = new Map(games.map(g => [String(g.game_id), g]));
  const seasons = [...new Set(tosses.map(t => t.season))].sort((a, b) => b - a);
  const latestSeason = seasons[0];
  const oldestSeason = seasons[seasons.length - 1];

  // 1. Toss winner → game winner (regular season, decisive games, opening toss only)
  const rsRegular = tosses.filter(t => t.toss_type === 'Regular' && t.game_type === 'Regular Season');
  const scoredGames = rsRegular.filter(t => {
    const g = gameMap.get(String(t.game_id));
    return g !== undefined && gameWinner(g) !== null;
  });
  const tossWonGame = scoredGames.filter(t => t.winner === gameWinner(gameMap.get(String(t.game_id))!));
  const gameWinRate = scoredGames.length > 0
    ? (Math.round((tossWonGame.length / scoredGames.length) * 1000) / 10).toFixed(1)
    : '50.0';

  // 2. Defer rate: latest season vs. oldest season in the dataset
  const getDeferRate = (season: number) => {
    const st = tosses.filter(t => t.season === season && t.toss_type === 'Regular' && t.winner_choice);
    if (st.length === 0) return 0;
    return Math.round((st.filter(t => t.winner_choice === 'Defer').length / st.length) * 100);
  };
  const latestDeferRate = getDeferRate(latestSeason);
  // Defer trend starts in 2008, the first season deferring was allowed
  const deferBaseSeason = Math.max(oldestSeason, DEFER_RULE_SEASON);
  const oldestDeferRate = getDeferRate(deferBaseSeason);

  // 3. Active win + loss streaks — use ALL tosses (Regular + OT), matching Records page behavior.
  //    Sort chronologically with Regular before OT for the same game.
  const allSorted = [...tosses].sort(compareTossesChronologically);

  const teamTossMap: Record<string, Toss[]> = {};
  allSorted.forEach(toss => {
    [toss.winner, toss.loser].forEach(team => {
      if (!team || team === 'Unknown') return;
      if (!teamTossMap[team]) teamTossMap[team] = [];
      teamTossMap[team].push(toss);
    });
  });

  const defunctSet = new Set(teams.filter(t => t.defunct).map(t => t.abbreviation));
  const activeTeamSet = new Set(teams.map(t => t.abbreviation));

  let bestWinStreak = 0; let bestWinTeams: string[] = [];
  let bestLossStreak = 0; let bestLossTeams: string[] = [];

  // All-time records
  let allTimeWinStreak = 0; let allTimeWinTeam = '';
  let allTimeLossStreak = 0; let allTimeLossTeam = '';
  let bestWinPct = 0; let bestWinPctTeam = '';
  let worstWinPct = 101; let worstWinPctTeam = '';
  let mostDefersStreak = 0; let mostDefersTeam = '';

  Object.keys(teamTossMap).sort().forEach(team => {
    if (defunctSet.has(team) || !activeTeamSet.has(team)) return;
    const list = teamTossMap[team]; // chronological
    const recentFirst = [...list].reverse();
    let winStreak = 0, loseStreak = 0;

    // Current run: count back from the most recent toss until the result flips
    const wonLast = recentFirst[0]?.winner === team;
    for (const toss of recentFirst) {
      if ((toss.winner === team) !== wonLast) break;
      if (wonLast) winStreak++; else loseStreak++;
    }

    if (winStreak > bestWinStreak) { bestWinStreak = winStreak; bestWinTeams = [team]; }
    else if (winStreak === bestWinStreak && winStreak > 0) { bestWinTeams.push(team); }
    if (loseStreak > bestLossStreak) { bestLossStreak = loseStreak; bestLossTeams = [team]; }
    else if (loseStreak === bestLossStreak && loseStreak > 0) { bestLossTeams.push(team); }

    // All-time longest streaks
    let curW = 0, curL = 0;
    list.forEach(t => {
      if (t.winner === team) {
        curW++; curL = 0;
        if (curW > allTimeWinStreak) { allTimeWinStreak = curW; allTimeWinTeam = team; }
      } else {
        curL++; curW = 0;
        if (curL > allTimeLossStreak) { allTimeLossStreak = curL; allTimeLossTeam = team; }
      }
    });

    // Best / worst win rate (min 50 tosses)
    if (list.length >= 50) {
      const wins = list.filter(t => t.winner === team).length;
      const pct = (wins / list.length) * 100;
      if (pct > bestWinPct) { bestWinPct = pct; bestWinPctTeam = team; }
      if (pct < worstWinPct) { worstWinPct = pct; worstWinPctTeam = team; }
    }
  });

  // Most consecutive defers (Regular opening tosses only)
  const regularByWinner: Record<string, Toss[]> = {};
  allSorted
    .filter(t => t.toss_type === 'Regular' && t.game_type !== 'Preseason')
    .forEach(t => {
      if (!regularByWinner[t.winner]) regularByWinner[t.winner] = [];
      regularByWinner[t.winner].push(t);
    });
  Object.keys(regularByWinner).sort().forEach(team => {
    if (defunctSet.has(team) || !activeTeamSet.has(team)) return;
    let cur = 0;
    regularByWinner[team].forEach(t => {
      if (t.winner_choice === 'Defer') { cur++; if (cur > mostDefersStreak) { mostDefersStreak = cur; mostDefersTeam = team; } }
      else cur = 0;
    });
  });

  // Most lopsided H2H rivalry (Regular tosses, min 5 meetings, active teams only)
  const pairWins: Record<string, number> = {};
  const pairGames: Record<string, number> = {};
  allSorted
    .filter(t => t.toss_type === 'Regular' && !defunctSet.has(t.winner) && !defunctSet.has(t.loser) && activeTeamSet.has(t.winner) && activeTeamSet.has(t.loser))
    .forEach(t => {
      const sortedKey = [t.winner, t.loser].sort().join('|');
      pairGames[sortedKey] = (pairGames[sortedKey] || 0) + 1;
      const winKey = `${t.winner}|${t.loser}`;
      pairWins[winKey] = (pairWins[winKey] || 0) + 1;
    });
  let lopsidedWins = 0, lopsidedTotal = 0, lopsidedTeam = '', lopsidedOpp = '';
  Object.keys(pairWins).sort().forEach(key => {
    const [team, opp] = key.split('|');
    const sortedKey = [team, opp].sort().join('|');
    const total = pairGames[sortedKey] || 0;
    if (total < 5) return;
    const wins = pairWins[key] || 0;
    const rate = wins / total, best = lopsidedWins / Math.max(lopsidedTotal, 1);
    if (rate > best || (rate === best && total > lopsidedTotal)) { // ties -> more meetings
      lopsidedWins = wins; lopsidedTotal = total; lopsidedTeam = team; lopsidedOpp = opp;
    }
  });

  return {
    gameWinRate,
    totalScoredGames: scoredGames.length,
    latestSeason,
    oldestSeason,
    deferBaseSeason,
    latestDeferRate,
    oldestDeferRate,
    activeWinStreak: bestWinStreak,
    winStreakTeams: bestWinTeams,
    activeLossStreak: bestLossStreak,
    lossStreakTeams: bestLossTeams,
    allTimeWinStreak, allTimeWinTeam,
    allTimeLossStreak, allTimeLossTeam,
    bestWinPct: Math.round(bestWinPct * 10) / 10, bestWinPctTeam,
    worstWinPct: Math.round(worstWinPct * 10) / 10, worstWinPctTeam,
    mostDefersStreak, mostDefersTeam,
    lopsidedWins, lopsidedTotal, lopsidedTeam, lopsidedOpp,
  };
}

export type HomeStats = NonNullable<ReturnType<typeof computeHomeStats>>;
