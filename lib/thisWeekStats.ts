import { Toss, Game } from './types';
import { calculateTeamStats } from './calculations';

export interface TeamTrend { tossWinPct: number; deferPct: number; currentStreak: number }

export interface ThisWeekStats {
  teams: Record<string, TeamTrend>;
  /** `"A|B"` -> opening tosses A won against B (same scope as `teams`). */
  pairWins: Record<string, number>;
}

/**
 * Everything the This Week page needs, computed on the server so the page ships
 * a few KB of per-team numbers instead of the whole history. Live matchups come
 * from ESPN in the browser, so head-to-head counts are sent for every pairing.
 *
 * Scope: regular season + postseason opening tosses (no preseason, no overtime).
 */
export function computeThisWeekStats(tosses: Toss[], games: Game[]): ThisWeekStats {
  const scoped = tosses.filter(t => t.game_type !== 'Preseason' && t.toss_type === 'Regular');
  const gameById = new Map(games.map(g => [String(g.game_id), g]));
  const stats = calculateTeamStats(scoped, games, t => gameById.get(String(t.game_id)));

  const teams: Record<string, TeamTrend> = {};
  for (const s of stats) {
    teams[s.abbr] = { tossWinPct: s.tossWinPct, deferPct: s.deferPct, currentStreak: s.currentStreak };
  }

  const pairWins: Record<string, number> = {};
  for (const t of scoped) {
    const key = `${t.winner}|${t.loser}`;
    pairWins[key] = (pairWins[key] ?? 0) + 1;
  }
  return { teams, pairWins };
}
