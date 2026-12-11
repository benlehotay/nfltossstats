/** Shared low-level utilities for toss data. */

/** Minimal game shape needed to decide a winner. */
export interface ScoredGameLike {
  home_team: string;
  away_team: string;
  home_score: number | null;
  away_score: number | null;
}

/** Abbreviation of the team that won, or null for a tie / a game without a final score. */
export function gameWinner(g: ScoredGameLike): string | null {
  if (g.home_score == null || g.away_score == null || g.home_score === g.away_score) return null;
  return g.home_score > g.away_score ? g.home_team : g.away_team;
}

/** Minimal shape required by compareTossesChronologically. */
export interface TossLike {
  game_date?: string | null;
  season: number;
  week: number;
  winner: string;
  loser: string;
  toss_type: string;
}

/**
 * Canonical chronological sort comparator for toss records.
 * Primary: game_date (when both present). Fallback: season → week.
 * Tie-break: Regular before Overtime for the same game.
 */
export function compareTossesChronologically(a: TossLike, b: TossLike): number {
  if (a.game_date && b.game_date) {
    const d = new Date(a.game_date).getTime() - new Date(b.game_date).getTime();
    if (d !== 0) return d;
  } else if (a.season !== b.season) {
    return a.season - b.season;
  } else if (a.week !== b.week) {
    return a.week - b.week;
  }

  const sameGame =
    a.game_date === b.game_date &&
    ((a.winner === b.winner && a.loser === b.loser) ||
      (a.winner === b.loser && a.loser === b.winner));

  if (sameGame) {
    if (a.toss_type === 'Regular' && b.toss_type === 'Overtime') return -1;
    if (a.toss_type === 'Overtime' && b.toss_type === 'Regular') return 1;
  }

  return 0;
}

/** Minimal shape required by formatWeekLabel / formatWeekLabelCompact. */
export interface WeekLabelable {
  game_type: string;
  week: number;
  round_name?: string | null;
}

/**
 * Human-readable label for where a toss falls in the season. Postseason
 * games are identified by round, not week number — the GSIS week counter
 * for a Divisional-round game is still "1", so showing "Week 1" for a
 * playoff game is actively misleading. Falls back to a week number only
 * when round_name is missing.
 */
export function formatWeekLabel(t: WeekLabelable): string {
  if (t.game_type === 'Postseason') return t.round_name || `Playoff Week ${t.week}`;
  if (t.game_type === 'Preseason') return `Pre Week ${t.week}`;
  return `Week ${t.week}`;
}

/** Compact form for tight row subtitles: "Wild Card" / "Pre Wk 1" / "Wk 1". */
export function formatWeekLabelCompact(t: WeekLabelable): string {
  if (t.game_type === 'Postseason') return t.round_name || `Playoff Wk ${t.week}`;
  if (t.game_type === 'Preseason') return `Pre Wk ${t.week}`;
  return `Wk ${t.week}`;
}

/** Defer rate as a rounded integer percentage. Returns 0 when wins === 0. */
/**
 * The option to defer the opening-toss choice to the second half only became
 * legal in 2008. Before that, every toss winner received (or, rarely, picked a
 * goal), so including pre-2008 seasons in a defer rate just drags it toward 0.
 * Every defer-rate denominator on the site should use isDeferEra().
 */
export const DEFER_RULE_SEASON = 2008;
export const isDeferEra = (t: { season: number }) => t.season >= DEFER_RULE_SEASON;

export function deferRatePct(defers: number, wins: number): number {
  return wins > 0 ? Math.round((defers / wins) * 100) : 0;
}

/**
 * Safe min/max season over potentially large arrays.
 * Uses reduce to avoid the call-stack limit of Math.min(...largeArray).
 */
export function minSeason(tosses: { season: number }[], fallback = 2010): number {
  if (tosses.length === 0) return fallback;
  return tosses.reduce((m, t) => (t.season < m ? t.season : m), tosses[0].season);
}

export function maxSeason(tosses: { season: number }[], fallback = new Date().getFullYear()): number {
  if (tosses.length === 0) return fallback;
  return tosses.reduce((m, t) => (t.season > m ? t.season : m), tosses[0].season);
}
