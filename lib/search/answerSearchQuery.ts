import { Toss, Game, Team } from '@/lib/types';
import { ParsedSearchQuery } from './parseSearchQuery';

/** A run of headline text. `teamAbbr` present means "render this as a link
 * to /team/{abbr}" — lets the UI stay dumb (map + render) while this module
 * stays the single source of truth for which mentions are real teams. */
export interface HeadlineSegment {
  text: string;
  teamAbbr?: string;
}

export interface SearchAnswer {
  headline: HeadlineSegment[];
  subtext: string[];
  count: number;
  total: number;
  percentage: number | null;
  primaryTeam: Team | undefined;
  opponentTeam: Team | null | undefined;
  results: Array<{ toss: Toss; game: Game | undefined }>;
}

function seg(text: string): HeadlineSegment {
  return { text };
}

function teamSeg(team: Team): HeadlineSegment {
  return { text: team.name, teamAbbr: team.abbreviation };
}

function pickDisplayTeam(codes: string[], teams: Team[]): Team | undefined {
  const matches = teams.filter(t => codes.includes(t.abbreviation));
  return matches.find(t => !t.defunct) ?? matches[0];
}

function franchiseNote(codes: string[], teams: Team[], display: Team | undefined): string | null {
  if (codes.length <= 1) return null;
  const others = teams.filter(t => codes.includes(t.abbreviation) && t.abbreviation !== display?.abbreviation);
  if (others.length === 0) return null;
  return `Includes games played as the ${others.map(t => t.name).join(' and ')}.`;
}

// Every clause here leads with its own space, so segments can just be
// concatenated in render order with no extra join logic.
function describeScope(query: ParsedSearchQuery, opponentTeam: Team | null | undefined, hasTeam: boolean): HeadlineSegment[] {
  const parts: HeadlineSegment[] = [];

  if (opponentTeam) {
    parts.push(seg(' against the '));
    parts.push(teamSeg(opponentTeam));
  }
  if (hasTeam && query.location === 'home') parts.push(seg(' at home'));
  else if (hasTeam && query.location === 'away') parts.push(seg(' on the road'));

  if (query.roundName) parts.push(seg(` in the ${query.roundName}`));

  // "in Week 17 of the 2019 season" reads better than two separate "in ___"
  // clauses when both a week and one exact season are given.
  const exactSeason = query.seasonDescribed && !query.lastNSeasons &&
    query.seasonStart != null && query.seasonEnd != null && query.seasonStart === query.seasonEnd
    ? query.seasonStart
    : null;

  if (query.weekNumber != null && exactSeason != null) {
    parts.push(seg(` in Week ${query.weekNumber} of the ${exactSeason} season`));
  } else {
    if (query.weekNumber != null) parts.push(seg(` in Week ${query.weekNumber}`));
    if (exactSeason != null) parts.push(seg(` in ${exactSeason}`));
  }

  if (query.seasonDescribed && exactSeason == null) {
    if (query.lastNSeasons) parts.push(seg(` over the last ${query.lastNSeasons} seasons`));
    else if (query.seasonStart != null && query.seasonEnd != null) {
      parts.push(seg(` between ${query.seasonStart} and ${query.seasonEnd}`));
    } else if (query.seasonStart != null) {
      parts.push(seg(` since ${query.seasonStart}`));
    } else if (query.seasonEnd != null) {
      parts.push(seg(` through ${query.seasonEnd}`));
    }
  }

  if (query.tossType === 'Overtime') parts.push(seg(' in overtime'));
  // Don't say "in the postseason" on top of an already-specific round name.
  if (!query.roundName && query.gameTypes.length === 1) parts.push(seg(` in the ${query.gameTypes[0].toLowerCase()}`));

  return parts;
}

function resolveSeasonBounds(query: ParsedSearchQuery, tosses: Toss[]): { start: number; end: number } {
  const seasons = tosses.map(t => t.season);
  const dataMin = seasons.length ? Math.min(...seasons) : 0;
  const dataMax = seasons.length ? Math.max(...seasons) : 0;

  if (query.lastNSeasons) {
    return { start: dataMax - query.lastNSeasons + 1, end: dataMax };
  }
  return {
    start: query.seasonStart ?? dataMin,
    end: query.seasonEnd ?? dataMax,
  };
}

function pct(count: number, total: number): number | null {
  return total > 0 ? Math.round((count / total) * 1000) / 10 : null;
}

function sortByRecency(a: Toss, b: Toss): number {
  if (a.game_date && b.game_date) return new Date(b.game_date).getTime() - new Date(a.game_date).getTime();
  return b.season - a.season || b.week - a.week;
}

export function answerSearchQuery(query: ParsedSearchQuery, tosses: Toss[], games: Game[], teams: Team[]): SearchAnswer {
  const gameById = new Map(games.map(g => [String(g.game_id), g]));
  const getGame = (t: Toss) => gameById.get(String(t.game_id));

  const hasTeam = query.primaryCodes !== null;
  const { start, end } = resolveSeasonBounds(query, tosses);
  const primaryTeam = hasTeam ? pickDisplayTeam(query.primaryCodes!, teams) : undefined;
  const opponentTeam = query.opponentCodes ? pickDisplayTeam(query.opponentCodes, teams) : null;
  const scope = describeScope(query, opponentTeam, hasTeam);
  // Falls back to the raw matched phrase on the rare chance a team's codes
  // don't resolve to a row in `teams` — plain text, not a broken link.
  const subjectSeg = primaryTeam ? teamSeg(primaryTeam) : seg(query.primaryLabel ?? '');

  const subtext: string[] = [];
  if (hasTeam) {
    const primaryNote = franchiseNote(query.primaryCodes!, teams, primaryTeam);
    if (primaryNote) subtext.push(primaryNote);
  }
  if (opponentTeam) {
    const opponentNote = franchiseNote(query.opponentCodes!, teams, opponentTeam);
    if (opponentNote) subtext.push(opponentNote);
  }

  let base = tosses.filter(t =>
    t.season >= start && t.season <= end &&
    query.gameTypes.includes(t.game_type) &&
    t.toss_type === query.tossType
  );

  if (hasTeam) {
    const primaryCodes = query.primaryCodes!;
    base = base.filter(t => primaryCodes.includes(t.winner) || primaryCodes.includes(t.loser));
  }

  if (query.roundName) {
    base = base.filter(t => t.round_name === query.roundName);
  }

  if (query.weekNumber != null) {
    base = base.filter(t => t.week === query.weekNumber);
  }

  if (hasTeam && query.opponentCodes) {
    const primaryCodes = query.primaryCodes!;
    const opponentCodes = query.opponentCodes;
    base = base.filter(t => {
      const other = primaryCodes.includes(t.winner) ? t.loser : t.winner;
      return opponentCodes.includes(other);
    });
  }

  // Home/away is only meaningful relative to a specific team — silently
  // ignored (not guessed at) when no team was named.
  if (hasTeam && query.location) {
    const primaryCodes = query.primaryCodes!;
    base = base.filter(t => {
      const g = getGame(t);
      if (!g) return false;
      return query.location === 'home'
        ? primaryCodes.includes(g.home_team)
        : primaryCodes.includes(g.away_team);
    });
  }

  if (base.length === 0) {
    const headline: HeadlineSegment[] = hasTeam
      ? [subjectSeg, seg(': no matching games found'), ...scope, seg('. Try widening the season range or double-checking the team names.')]
      : [seg('No coin tosses found'), ...scope, seg('. Try widening the filters.')];
    return {
      headline,
      subtext,
      count: 0,
      total: 0,
      percentage: null,
      primaryTeam,
      opponentTeam,
      results: [],
    };
  }

  // ── League-wide mode: no team named ────────────────────────────────────
  if (!hasTeam) {
    let subset: Toss[];
    let count: number;
    let total: number;
    let headline: HeadlineSegment[];

    if (query.choiceFilter) {
      subset = base.filter(t => t.winner_choice === query.choiceFilter);
      count = subset.length;
      total = base.length;
      const p = pct(count, total);
      headline = [
        seg(`The coin toss winner chose to ${query.choiceFilter.toLowerCase()} ${count} of ${total} time${total === 1 ? '' : 's'}`),
        ...scope,
        seg(p !== null ? ` (${p}%).` : '.'),
      ];
    } else if (query.outcomeMode === 'game_win' || query.outcomeMode === 'game_loss') {
      const regularOnly = base.filter(t => t.toss_type === 'Regular');
      const withScore = regularOnly.filter(t => {
        const g = getGame(t);
        return g && g.home_score != null && g.away_score != null && g.home_score !== g.away_score;
      });
      subset = withScore.filter(t => {
        const g = getGame(t)!;
        const gameWinner = (g.home_score ?? 0) > (g.away_score ?? 0) ? g.home_team : g.away_team;
        const tossWinnerWonGame = gameWinner === t.winner;
        return query.outcomeMode === 'game_win' ? tossWinnerWonGame : !tossWinnerWonGame;
      });
      count = subset.length;
      total = withScore.length;
      const p = pct(count, total);
      headline = total === 0
        ? [seg('No decided games found'), ...scope, seg(' to measure toss-to-game correlation.')]
        : query.outcomeMode === 'game_win'
        ? [seg(`The coin toss winner also won the game ${count} of ${total} time${total === 1 ? '' : 's'}`), ...scope, seg(` (${p}%).`)]
        : [seg(`The coin toss winner lost the game ${count} of ${total} time${total === 1 ? '' : 's'}`), ...scope, seg(` (${p}%).`)];
    } else {
      subset = base;
      count = base.length;
      total = base.length;
      headline = [seg(`Found ${total} coin toss${total === 1 ? '' : 'es'}`), ...scope, seg('.')];
    }

    const results = [...subset].sort(sortByRecency).map(toss => ({ toss, game: getGame(toss) }));

    return {
      headline,
      subtext,
      count,
      total,
      percentage: pct(count, total),
      primaryTeam: undefined,
      opponentTeam: null,
      results,
    };
  }

  // ── Team-scoped mode ────────────────────────────────────────────────────
  let subset: Toss[];
  let count: number;
  let total: number;
  let headline: HeadlineSegment[];

  switch (query.outcomeMode) {
    case 'toss_win': {
      const tossWins = base.filter(t => query.primaryCodes!.includes(t.winner));
      if (query.choiceFilter) {
        subset = tossWins.filter(t => t.winner_choice === query.choiceFilter);
        count = subset.length;
        total = tossWins.length;
        headline = total === 0
          ? [subjectSeg, seg(` hasn't won the coin toss in a game that matches`), ...scope, seg(", so there's no defer/receive choice to measure.")]
          : [subjectSeg, seg(` chose to ${query.choiceFilter.toLowerCase()} ${count} of ${total} time${total === 1 ? '' : 's'} after winning the toss`), ...scope, seg(` (${pct(count, total)}%).`)];
      } else {
        subset = tossWins;
        count = subset.length;
        total = base.length;
        headline = [subjectSeg, seg(` has won the coin toss ${count} of ${total} time${total === 1 ? '' : 's'}`), ...scope, seg(` (${pct(count, total)}%).`)];
      }
      break;
    }
    case 'toss_loss': {
      subset = base.filter(t => query.primaryCodes!.includes(t.loser));
      count = subset.length;
      total = base.length;
      headline = [subjectSeg, seg(` has lost the coin toss ${count} of ${total} time${total === 1 ? '' : 's'}`), ...scope, seg(` (${pct(count, total)}%).`)];
      break;
    }
    case 'game_win':
    case 'game_loss': {
      const tossWins = base.filter(t => query.primaryCodes!.includes(t.winner) && t.toss_type === 'Regular');
      const withScore = tossWins.filter(t => {
        const g = getGame(t);
        return g && g.home_score != null && g.away_score != null && g.home_score !== g.away_score;
      });
      subset = withScore.filter(t => {
        const g = getGame(t)!;
        const gameWinner = (g.home_score ?? 0) > (g.away_score ?? 0) ? g.home_team : g.away_team;
        const wonGame = query.primaryCodes!.includes(gameWinner);
        return query.outcomeMode === 'game_win' ? wonGame : !wonGame;
      });
      count = subset.length;
      total = withScore.length;
      const p = pct(count, total);
      headline = total === 0
        ? [subjectSeg, seg(` hasn't won the coin toss in a decided game`), ...scope, seg(", so there's nothing to measure yet.")]
        : query.outcomeMode === 'game_win'
        ? [subjectSeg, seg(` won the coin toss and went on to win the game ${count} of ${total} time${total === 1 ? '' : 's'}`), ...scope, seg(` (${p}%).`)]
        : [subjectSeg, seg(` won the coin toss but lost the game ${count} of ${total} time${total === 1 ? '' : 's'}`), ...scope, seg(` (${p}%).`)];
      break;
    }
    default: {
      subset = base;
      count = base.filter(t => query.primaryCodes!.includes(t.winner)).length;
      total = base.length;
      const losses = total - count;
      const p = pct(count, total);
      headline = [subjectSeg, seg(` has a coin toss record of ${count}-${losses}`), ...scope, seg(` (${p}% win rate).`)];
    }
  }

  const results = [...subset].sort(sortByRecency).map(toss => ({ toss, game: getGame(toss) }));

  return {
    headline,
    subtext,
    count,
    total,
    percentage: pct(count, total),
    primaryTeam,
    opponentTeam,
    results,
  };
}
