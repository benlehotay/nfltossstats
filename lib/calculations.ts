import { Toss, Game, Team, TeamStat } from './types';
import { compareTossesChronologically, gameWinner, isDeferEra } from './tossUtils';

// Helper function to format dates without timezone shift
// Dates from DB are stored as YYYY-MM-DD and should display as-is
export function formatGameDate(dateString: string): string {
  if (!dateString) return '';
  // Parse as UTC to prevent timezone conversion
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.toLocaleDateString('en-US', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric'
  });
}

interface TeamAccumulator {
  abbr: string;
  totalTosses: number;
  tossWins: number;
  defers: number;
  deferEligibleWins: number; // toss wins from 2008 on, when deferring became legal
  receives: number;
  history: Toss[];
  gameWins: number;
  gamesWithData: number;
}

export function calculateTeamStats(
  tosses: Toss[],
  games: Game[],
  getGameForToss: (toss: Toss) => Game | undefined
): TeamStat[] {
  const teamMap: Record<string, TeamAccumulator> = {};

  tosses.forEach(toss => {
    // IMPORTANT: Only count Regular tosses for team stats to avoid double-counting OT games
    // OT tosses are still tracked in history for streak calculations
    const isRegularToss = toss.toss_type === 'Regular';

    [toss.winner, toss.loser].forEach(team => {
      if (!team || team === 'Unknown') return;
      if (!teamMap[team]) {
        teamMap[team] = {
          abbr: team,
          totalTosses: 0,  // Only Regular tosses
          tossWins: 0,      // Only Regular toss wins
          defers: 0,
          deferEligibleWins: 0,
          receives: 0,
          history: [],      // All tosses (Regular + OT) for streak calculation
          gameWins: 0,
          gamesWithData: 0
        };
      }

      // Always add to history for streak calculations
      teamMap[team].history.push(toss);

      // Only count Regular tosses for matchup stats
      if (isRegularToss) {
        teamMap[team].totalTosses++;

        if (toss.winner === team) {
          teamMap[team].tossWins++;
          if (isDeferEra(toss)) teamMap[team].deferEligibleWins++;
          if (toss.winner_choice === 'Defer') teamMap[team].defers++;
          if (toss.winner_choice === 'Receive') teamMap[team].receives++;

          // Check game outcome
          // Ties have no winner and are left out of the game-win rate
          const game = getGameForToss(toss);
          const winner = game ? gameWinner(game) : null;
          if (winner) {
            teamMap[team].gamesWithData++;
            if (team === winner) teamMap[team].gameWins++;
          }
        }
      }
    });
  });

  return Object.values(teamMap).map((team: TeamAccumulator) => {
    const tossWinPct = team.totalTosses > 0 ? Math.round((team.tossWins / team.totalTosses) * 100) : 0;
    const gameWinPct = team.gamesWithData > 0 ? Math.round((team.gameWins / team.gamesWithData) * 100) : 0;
    const deferPct = team.deferEligibleWins > 0 ? Math.round((team.defers / team.deferEligibleWins) * 100) : 0;

    // Calculate streak - count BOTH Regular and OT tosses separately
    let streak = 0;

    // Sort all tosses chronologically, Regular before OT for same game
    const sortedHistory = [...team.history].sort(compareTossesChronologically);

    // Reverse to get most recent first
    const recentFirst = sortedHistory.reverse();

    if (recentFirst.length > 0) {
      const mostRecentIsWin = recentFirst[0].winner === team.abbr;
      for (const toss of recentFirst) {
        const currentIsWin = toss.winner === team.abbr;
        if (currentIsWin !== mostRecentIsWin) break;
        streak += mostRecentIsWin ? 1 : -1;
      }
    }

    return {
      abbr: team.abbr,
      totalTosses: team.totalTosses,
      tossWins: team.tossWins,
      tossWinPct,
      gameWinPct,
      deferPct,
      currentStreak: streak
    };
  });
}

export interface StreakRecord {
  team: string;
  teams: string[];          // more than one entry when teams are tied
  streak: number;
  games: Toss[];            // chronological
  gamesByTeam: Record<string, Toss[]>;
  startDate?: string;
  endDate?: string;
}

export interface Breakdown { label: string; value: string }

export interface PctRecord { team: string; percentage: number; wins: number; total: number; byYear: Breakdown[] }
export interface ConversionRecord { team: string; percentage: number; tossWins: number; gameWins: number; byOpponent: Breakdown[] }
export interface RivalryRecord { team: string; opponent: string; wins: number; losses: number; percentage: number; games: Toss[] }
export interface H2HStreakRecord { team: string; opponent: string; streak: number; games: Toss[] }
export interface SeasonRecord { team: string; season: number; wins: number; losses: number; percentage: number; games: Toss[] }

export interface AllRecords {
  longestTossWinStreak: StreakRecord;
  longestTossLoseStreak: StreakRecord;
  activeWinStreak: StreakRecord;
  activeLoseStreak: StreakRecord;
  bestTossWinPct: PctRecord;
  worstTossWinPct: PctRecord;
  bestConversion: ConversionRecord;
  mostConsecutiveDefers: StreakRecord;
  mostLopsidedRivalry: RivalryRecord;
  longestH2HStreak: H2HStreakRecord;
  bestSeasonRecord: SeasonRecord;
  worstSeasonRecord: SeasonRecord;
}

const emptyStreak = (): StreakRecord => ({ team: '', teams: [], streak: 0, games: [], gamesByTeam: {} });

function tossDateLabel(t: Toss | undefined): string {
  if (!t) return '';
  return t.game_date ? formatGameDate(t.game_date) : `${t.season} Wk ${t.week}`;
}

/** Longest run of consecutive tosses (in order) for which `hit` is true. */
function longestRun(tosses: Toss[], hit: (t: Toss) => boolean): Toss[] {
  let best: Toss[] = [];
  let current: Toss[] = [];
  for (const t of tosses) {
    if (hit(t)) {
      current.push(t);
      if (current.length > best.length) best = [...current];
    } else {
      current = [];
    }
  }
  return best;
}

/** Fold one team's streak into the running leader, keeping every team tied for the lead. */
function offerStreak(leader: StreakRecord, team: string, games: Toss[], withDates: boolean): StreakRecord {
  if (games.length === 0) return leader;
  if (games.length > leader.streak) {
    return {
      team,
      teams: [team],
      streak: games.length,
      games,
      gamesByTeam: { [team]: games },
      ...(withDates ? { startDate: tossDateLabel(games[0]), endDate: tossDateLabel(games[games.length - 1]) } : {}),
    };
  }
  if (games.length === leader.streak) {
    leader.teams.push(team);
    leader.gamesByTeam[team] = games;
  }
  return leader;
}

export function calculateAllRecords(
  tosses: Toss[],
  games: Game[],
  getGameForToss: (toss: Toss) => Game | undefined,
  teams: Team[]
): AllRecords {
  // Sort ALL tosses chronologically, ensuring Regular comes before OT for same game
  const sortedTosses = [...tosses].sort(compareTossesChronologically);
  const defunct = new Set(teams.filter(t => t.defunct).map(t => t.abbreviation));

  // Group tosses by team
  const teamTosses: Record<string, Toss[]> = {};
  sortedTosses.forEach(toss => {
    [toss.winner, toss.loser].forEach(team => {
      if (!teamTosses[team]) teamTosses[team] = [];
      teamTosses[team].push(toss);
    });
  });
  // Alphabetical so ties resolve the same way regardless of input order
  const teamList = Object.keys(teamTosses).sort();

  // Longest win / lose streaks (each toss counts, Regular and OT)
  let longestWin = emptyStreak();
  let longestLose = emptyStreak();
  teamList.forEach(team => {
    longestWin = offerStreak(longestWin, team, longestRun(teamTosses[team], t => t.winner === team), true);
    longestLose = offerStreak(longestLose, team, longestRun(teamTosses[team], t => t.loser === team), true);
  });

  // Active streaks (most recent tosses, including OT); defunct teams excluded
  let activeWin = emptyStreak();
  let activeLose = emptyStreak();
  teamList.forEach(team => {
    if (defunct.has(team)) return;
    const history = teamTosses[team];
    const last = history[history.length - 1];
    if (!last) return;
    const wonLast = last.winner === team;
    let i = history.length - 1;
    while (i >= 0 && (history[i].winner === team) === wonLast) i--;
    const run = history.slice(i + 1); // chronological
    if (wonLast) activeWin = offerStreak(activeWin, team, run, false);
    else activeLose = offerStreak(activeLose, team, run, false);
  });

  // Best/worst toss win percentage (count ALL tosses, min 50)
  let bestPct: PctRecord = { team: '', percentage: 0, wins: 0, total: 0, byYear: [] };
  let worstPct: PctRecord = { team: '', percentage: 100, wins: 0, total: 0, byYear: [] };

  teamList.forEach(team => {
    const wins = teamTosses[team].filter(t => t.winner === team).length;
    const total = teamTosses[team].length;
    if (total < 50) return;
    const pct = Math.round((wins / total) * 100);

    const yearBreakdown: Record<number, { wins: number; total: number }> = {};
    teamTosses[team].forEach(t => {
      if (!yearBreakdown[t.season]) yearBreakdown[t.season] = { wins: 0, total: 0 };
      yearBreakdown[t.season].total++;
      if (t.winner === team) yearBreakdown[t.season].wins++;
    });

    const byYear = Object.keys(yearBreakdown)
      .map(Number)
      .sort((a, b) => b - a)
      .slice(0, 10)
      .map(year => ({
        label: `${year}: ${yearBreakdown[year].wins}-${yearBreakdown[year].total - yearBreakdown[year].wins}`,
        value: `${Math.round((yearBreakdown[year].wins / yearBreakdown[year].total) * 100)}%`,
      }));

    // Ties go to the larger sample
    if (pct > bestPct.percentage || (pct === bestPct.percentage && total > bestPct.total)) bestPct = { team, percentage: pct, wins, total, byYear };
    if (pct < worstPct.percentage || (pct === worstPct.percentage && total > worstPct.total)) worstPct = { team, percentage: pct, wins, total, byYear };
  });

  // Best conversion rate (toss win → game win), decisive games only (ties excluded)
  let bestConv: ConversionRecord = { team: '', percentage: 0, tossWins: 0, gameWins: 0, byOpponent: [] };

  teamList.forEach(team => {
    const decided = teamTosses[team]
      .filter(t => t.winner === team)
      .map(t => {
        const game = getGameForToss(t);
        return { toss: t, winner: game ? gameWinner(game) : null };
      })
      .filter(x => x.winner !== null);
    if (decided.length < 20) return;

    const gameWins = decided.filter(x => x.winner === team).length;
    const pct = Math.round((gameWins / decided.length) * 100);

    const oppBreakdown: Record<string, { tossWins: number; gameWins: number }> = {};
    decided.forEach(({ toss, winner }) => {
      const opp = toss.loser;
      if (!oppBreakdown[opp]) oppBreakdown[opp] = { tossWins: 0, gameWins: 0 };
      oppBreakdown[opp].tossWins++;
      if (winner === team) oppBreakdown[opp].gameWins++;
    });

    const byOpponent = Object.keys(oppBreakdown)
      .filter(opp => oppBreakdown[opp].tossWins >= 3)
      .sort((a, b) =>
        oppBreakdown[b].gameWins / oppBreakdown[b].tossWins - oppBreakdown[a].gameWins / oppBreakdown[a].tossWins)
      .slice(0, 10)
      .map(opp => ({
        label: `vs ${opp}: ${oppBreakdown[opp].gameWins}/${oppBreakdown[opp].tossWins} games won`,
        value: `${Math.round((oppBreakdown[opp].gameWins / oppBreakdown[opp].tossWins) * 100)}%`,
      }));

    if (pct > bestConv.percentage || (pct === bestConv.percentage && decided.length > bestConv.tossWins)) {
      bestConv = { team, percentage: pct, tossWins: decided.length, gameWins, byOpponent };
    }
  });

  // Most consecutive defers (opening-toss wins only)
  let mostDefers = emptyStreak();
  teamList.forEach(team => {
    const wins = teamTosses[team].filter(t => t.winner === team && t.toss_type === 'Regular');
    const run = longestRun(wins, t => t.winner_choice === 'Defer');
    if (run.length > mostDefers.streak) mostDefers = offerStreak(emptyStreak(), team, run, true);
  });

  // Most lopsided rivalry (min 5 tosses) and longest head-to-head streak
  let mostLopsided: RivalryRecord = { team: '', opponent: '', wins: 0, losses: 0, percentage: 0, games: [] };
  let longestH2H: H2HStreakRecord = { team: '', opponent: '', streak: 0, games: [] };

  teamList.forEach(team => {
    const byOpponent: Record<string, Toss[]> = {};
    teamTosses[team].forEach(toss => {
      const opp = toss.winner === team ? toss.loser : toss.winner;
      (byOpponent[opp] ??= []).push(toss);
    });

    Object.entries(byOpponent).sort(([a], [b]) => a.localeCompare(b)).forEach(([opp, list]) => {
      const wins = list.filter(t => t.winner === team).length;
      const losses = list.length - wins;
      if (list.length >= 5) {
        const pct = Math.round((wins / list.length) * 100);
        const leaderTotal = mostLopsided.wins + mostLopsided.losses;
        if (pct > mostLopsided.percentage || (pct === mostLopsided.percentage && list.length > leaderTotal)) {
          mostLopsided = { team, opponent: opp, wins, losses, percentage: pct, games: list };
        }
      }
      const run = longestRun(list, t => t.winner === team);
      if (run.length > longestH2H.streak) {
        longestH2H = { team, opponent: opp, streak: run.length, games: run };
      }
    });
  });

  // Best/worst season records (min 10 tosses)
  let bestSeason: SeasonRecord = { team: '', season: 0, wins: 0, losses: 0, percentage: 0, games: [] };
  let worstSeason: SeasonRecord = { team: '', season: 0, wins: 0, losses: 0, percentage: 100, games: [] };

  teamList.forEach(team => {
    const bySeason: Record<number, Toss[]> = {};
    teamTosses[team].forEach(toss => { (bySeason[toss.season] ??= []).push(toss); });

    Object.entries(bySeason).forEach(([season, list]) => {
      if (list.length < 10) return;
      const wins = list.filter(t => t.winner === team).length;
      const losses = list.length - wins;
      const pct = Math.round((wins / list.length) * 100);
      const rec = { team, season: Number(season), wins, losses, percentage: pct, games: list };
      const n = list.length;
      if (pct > bestSeason.percentage || (pct === bestSeason.percentage && n > bestSeason.wins + bestSeason.losses)) bestSeason = rec;
      if (pct < worstSeason.percentage || (pct === worstSeason.percentage && n > worstSeason.wins + worstSeason.losses)) worstSeason = rec;
    });
  });

  return {
    longestTossWinStreak: longestWin,
    longestTossLoseStreak: longestLose,
    activeWinStreak: activeWin,
    activeLoseStreak: activeLose,
    bestTossWinPct: bestPct,
    worstTossWinPct: worstPct,
    bestConversion: bestConv,
    mostConsecutiveDefers: mostDefers,
    mostLopsidedRivalry: mostLopsided,
    longestH2HStreak: longestH2H,
    bestSeasonRecord: bestSeason,
    worstSeasonRecord: worstSeason
  };
}

interface OpponentAccumulator {
  abbr: string;
  totalMatchups: number;
  totalTosses: number;
  tossWins: number;
  gameWins: number;
  gamesWithData: number;
  tossHistory: Array<{ season: number; week: number; game_date: string; toss_type: string; opponentWon: boolean }>;
  gameIds: Set<string>;
}

// Calculate opponent stats for a single team (used in accordion expansion)
export function calculateOpponentStatsForTeam(
  tosses: Toss[],
  teamAbbr: string,
  getGameForToss: (toss: Toss) => Game | undefined
) {
  const opponentMap: Record<string, OpponentAccumulator> = {};

  // Sort ALL tosses chronologically, ensuring Regular comes before OT for same game
  const sortedTosses = [...tosses].filter(t => t.winner === teamAbbr || t.loser === teamAbbr)
    .sort(compareTossesChronologically);

  // Process each toss individually (both Regular and OT count)
  sortedTosses.forEach(toss => {
    const opponent = toss.winner === teamAbbr ? toss.loser : toss.winner;
    const teamWonToss = toss.winner === teamAbbr;

    if (!opponentMap[opponent]) {
      opponentMap[opponent] = {
        abbr: opponent,
        totalMatchups: 0,      // Games (Regular tosses only)
        totalTosses: 0,        // All tosses (Regular + OT) for toss win %
        tossWins: 0,           // All toss wins (Regular + OT)
        gameWins: 0,
        gamesWithData: 0,
        tossHistory: [],
        gameIds: new Set() // Track unique games to avoid double-counting OT
      };
    }

    // Count ALL tosses for toss win percentage
    opponentMap[opponent].totalTosses++;
    if (!teamWonToss) {
      opponentMap[opponent].tossWins++;
    }

    // Only count Regular tosses for game matchup count
    if (toss.toss_type === 'Regular') {
      opponentMap[opponent].totalMatchups++;
    }

    // Store EACH toss result for streak calculation (includes OT)
    opponentMap[opponent].tossHistory.push({
      season: toss.season,
      week: toss.week,
      game_date: toss.game_date,
      toss_type: toss.toss_type,
      opponentWon: !teamWonToss
    });

    // Only count each unique GAME once for game wins/losses
    const game = getGameForToss(toss);
    const winner = game ? gameWinner(game) : null;
    if (game && winner) {
      const gameKey = String(game.game_id);

      if (!opponentMap[opponent].gameIds.has(gameKey)) {
        opponentMap[opponent].gameIds.add(gameKey);
        opponentMap[opponent].gamesWithData++;

        if (opponent === winner) {
          opponentMap[opponent].gameWins++;
        }
      }
    }
  });

  return Object.values(opponentMap)
    .map((opp: OpponentAccumulator) => {
      // Calculate current streak from toss history (most recent tosses)
      let currentStreak = 0;
      if (opp.tossHistory.length > 0) {
        // Already sorted chronologically, just reverse for most recent first
        const recentFirst = [...opp.tossHistory].reverse();
        const mostRecentWin = recentFirst[0].opponentWon;

        // Count consecutive tosses with same result from most recent backwards
        for (const toss of recentFirst) {
          if (toss.opponentWon !== mostRecentWin) break;
          currentStreak += mostRecentWin ? 1 : -1;
        }
      }

      const { abbr, totalMatchups, totalTosses, tossWins, gameWins, gamesWithData, tossHistory } = opp;
      return {
        abbr, totalMatchups, totalTosses, tossWins, gameWins, gamesWithData, tossHistory,
        tossWinPct: opp.totalTosses > 0 ? Math.round((opp.tossWins / opp.totalTosses) * 100) : 0,
        gameWinPct: opp.gamesWithData > 0 ? Math.round((opp.gameWins / opp.gamesWithData) * 100) : 0,
        currentStreak: currentStreak
      };
    })
    .sort((a, b) => b.totalMatchups - a.totalMatchups);
}

interface OpponentAccumulator2 {
  abbr: string;
  totalMatchups: number;
  totalTosses: number;
  tossWins: number;
  gameWins: number;
  gamesWithData: number;
  gameHistory: Array<{ season: number; week: number; game_date: string; opponentWonGame: boolean }>;
  gameIds: Set<string>;
}

// Calculate opponent stats when filtering by specific teams
export function calculateOpponentStats(
  filteredTosses: Toss[],
  filteredTeams: { abbr: string }[],
  getGameForToss: (toss: Toss) => Game | undefined
) {
  const opponentMap: Record<string, OpponentAccumulator2> = {};

  // Get set of filtered team abbreviations
  const filteredTeamAbbrs = new Set(filteredTeams.map(t => t.abbr));

  // Go through each toss and find opponents
  filteredTosses.forEach(toss => {
    let opponent: string;
    let opponentWonToss: boolean;

    // Determine who the opponent is
    if (filteredTeamAbbrs.has(toss.winner) && !filteredTeamAbbrs.has(toss.loser)) {
      // Filtered team won toss, loser is opponent
      opponent = toss.loser;
      opponentWonToss = false;
    } else if (filteredTeamAbbrs.has(toss.loser) && !filteredTeamAbbrs.has(toss.winner)) {
      // Filtered team lost toss, winner is opponent
      opponent = toss.winner;
      opponentWonToss = true;
    } else {
      // Either both are filtered teams or neither is (shouldn't happen with proper filtering)
      return;
    }

    // Initialize opponent if first time seeing them
    if (!opponentMap[opponent]) {
      opponentMap[opponent] = {
        abbr: opponent,
        totalMatchups: 0,
        totalTosses: 0,
        tossWins: 0,
        gameWins: 0,
        gamesWithData: 0,
        gameHistory: [],
        gameIds: new Set()
      };
    }

    // Count ALL tosses for toss win percentage
    opponentMap[opponent].totalTosses++;
    if (opponentWonToss) {
      opponentMap[opponent].tossWins++;
    }

    // Only count Regular tosses for game matchup count
    if (toss.toss_type === 'Regular') {
      opponentMap[opponent].totalMatchups++;
    }

    // Only count each unique GAME once for game wins/losses
    const game = getGameForToss(toss);
    const winner = game ? gameWinner(game) : null;
    if (game && winner) {
      const gameKey = String(game.game_id);

      if (!opponentMap[opponent].gameIds.has(gameKey)) {
        opponentMap[opponent].gameIds.add(gameKey);
        opponentMap[opponent].gamesWithData++;

        // Game win = opponent won (from opponent's perspective)
        const opponentWonGame = winner === opponent;

        if (opponentWonGame) {
          opponentMap[opponent].gameWins++;
        }

        opponentMap[opponent].gameHistory.push({
          season: toss.season,
          week: toss.week,
          game_date: toss.game_date,
          opponentWonGame
        });
      }
    }
  });

  const results = Object.values(opponentMap).map((opp: OpponentAccumulator2) => {
    // Calculate streak from game history
    let streak = 0;
    if (opp.gameHistory.length > 0) {
      const recentFirst = [...opp.gameHistory].reverse();
      const mostRecentWin = recentFirst[0].opponentWonGame;

      for (const game of recentFirst) {
        if (game.opponentWonGame !== mostRecentWin) break;
        streak += mostRecentWin ? 1 : -1;
      }
    }

    const { abbr, totalMatchups, totalTosses, tossWins, gameWins, gamesWithData, gameHistory } = opp;
    return {
      abbr, totalMatchups, totalTosses, tossWins, gameWins, gamesWithData, gameHistory,
      tossWinPct: opp.totalTosses > 0 ? Math.round((opp.tossWins / opp.totalTosses) * 100) : 0,
      gameWinPct: opp.gamesWithData > 0 ? Math.round((opp.gameWins / opp.gamesWithData) * 100) : 0,
      currentStreak: streak
    };
  })
  .sort((a, b) => b.totalMatchups - a.totalMatchups);


  return results;
}
