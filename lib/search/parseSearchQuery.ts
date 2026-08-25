import { Team } from '@/lib/types';
import { buildAliasIndex } from './teamAliases';

export type Outcome = 'toss_win' | 'toss_loss' | 'game_win' | 'game_loss';

export interface ParsedSearchQuery {
  raw: string;
  primaryCodes: string[] | null; // null = no team specified (league-wide query)
  primaryLabel: string | null;
  opponentCodes: string[] | null;
  opponentLabel: string | null;
  location: 'home' | 'away' | null; // only meaningful when primaryCodes is set
  seasonStart: number | null; // null = data minimum
  seasonEnd: number | null;   // null = data maximum
  lastNSeasons: number | null; // resolved against data bounds at answer time; overrides start/end
  seasonDescribed: boolean;   // did the user actually constrain the season, for headline wording
  gameTypes: string[];
  gameTypesExplicit: boolean; // did the user say so, vs. us defaulting
  tossType: 'Regular' | 'Overtime';
  choiceFilter: 'Defer' | 'Receive' | null;
  outcomeMode: Outcome | null; // null = "give me the overall record" / "just list them"
  roundName: string | null;   // e.g. "Super Bowl", "Divisional" — implies Postseason
  weekNumber: number | null;  // exact GSIS week number
}

export type ParseResult =
  | { ok: true; query: ParsedSearchQuery }
  | { ok: false; error: string };

interface TeamMention {
  index: number;
  phrase: string;
  codes: string[];
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findTeamMentions(text: string, teams: Team[]): TeamMention[] {
  const index = buildAliasIndex(teams);
  let masked = text;
  const mentions: TeamMention[] = [];

  for (const entry of index) {
    const re = new RegExp(`\\b${escapeRegExp(entry.phrase)}\\b`, 'gi');
    let match: RegExpExecArray | null;
    while ((match = re.exec(masked)) !== null) {
      mentions.push({ index: match.index, phrase: entry.phrase, codes: entry.codes });
      // Blank out the matched span (preserving length/positions) so shorter,
      // overlapping phrases can't re-match inside an already-claimed mention.
      masked =
        masked.slice(0, match.index) +
        ' '.repeat(match[0].length) +
        masked.slice(match.index + match[0].length);
    }
  }

  return mentions.sort((a, b) => a.index - b.index);
}

function parseSeason(text: string): {
  seasonStart: number | null;
  seasonEnd: number | null;
  lastNSeasons: number | null;
  seasonDescribed: boolean;
} {
  let m: RegExpMatchArray | null;

  if ((m = text.match(/\bbetween\s+(\d{4})\s+and\s+(\d{4})\b/))) {
    const [a, b] = [parseInt(m[1]), parseInt(m[2])];
    return { seasonStart: Math.min(a, b), seasonEnd: Math.max(a, b), lastNSeasons: null, seasonDescribed: true };
  }
  if ((m = text.match(/\bsince\s+(\d{4})\b/))) {
    return { seasonStart: parseInt(m[1]), seasonEnd: null, lastNSeasons: null, seasonDescribed: true };
  }
  if ((m = text.match(/\bafter\s+(\d{4})\b/))) {
    return { seasonStart: parseInt(m[1]) + 1, seasonEnd: null, lastNSeasons: null, seasonDescribed: true };
  }
  if ((m = text.match(/\bbefore\s+(\d{4})\b/))) {
    return { seasonStart: null, seasonEnd: parseInt(m[1]) - 1, lastNSeasons: null, seasonDescribed: true };
  }
  if ((m = text.match(/\blast\s+(\d+)\s+seasons?\b/))) {
    return { seasonStart: null, seasonEnd: null, lastNSeasons: parseInt(m[1]), seasonDescribed: true };
  }
  if ((m = text.match(/\b(?:in|during|for)\s+(?:the\s+)?(\d{4})\s*(?:season)?\b/))) {
    const y = parseInt(m[1]);
    return { seasonStart: y, seasonEnd: y, lastNSeasons: null, seasonDescribed: true };
  }
  return { seasonStart: null, seasonEnd: null, lastNSeasons: null, seasonDescribed: false };
}

// Playoff round names as they actually appear in round_name. The data
// doesn't distinguish AFC/NFC championship games — both phrasings map to
// the one "Conference Championship" value, so that's the most specific
// answer we can give without guessing at a split the data doesn't have.
const ROUND_ALIASES: Array<{ pattern: RegExp; name: string }> = [
  { pattern: /\bsuper\s*bowl\b/, name: 'Super Bowl' },
  { pattern: /\bwild\s*card\b/, name: 'Wild Card' },
  { pattern: /\bdivisional(?:\s+round)?\b/, name: 'Divisional' },
  { pattern: /\b(?:afc|nfc)?\s*conference\s*championships?\b|\bconference\s*title\s*game\b/, name: 'Conference Championship' },
];

function parseRound(text: string): string | null {
  for (const { pattern, name } of ROUND_ALIASES) {
    if (pattern.test(text)) return name;
  }
  return null;
}

function parseWeekNumber(text: string): number | null {
  const m = text.match(/\bweek\s+(\d{1,2})\b/) ?? text.match(/\bwk\.?\s*(\d{1,2})\b/);
  return m ? parseInt(m[1], 10) : null;
}

function parseGameTypes(text: string): { gameTypes: string[]; explicit: boolean } {
  const types: string[] = [];
  if (/\bpreseason\b/.test(text)) types.push('Preseason');
  if (/\bplayoffs?\b|\bpostseason\b/.test(text)) types.push('Postseason');
  if (/\bregular season\b|\bregular\b/.test(text)) types.push('Regular Season');
  if (types.length > 0) return { gameTypes: types, explicit: true };
  return { gameTypes: ['Regular Season', 'Postseason'], explicit: false };
}

function parseOutcome(text: string): { choiceFilter: 'Defer' | 'Receive' | null; outcomeMode: Outcome | null } {
  const choiceFilter: 'Defer' | 'Receive' | null = /\bdefer(?:red|ring)?\b/.test(text)
    ? 'Defer'
    : /\breceiv(?:e|ed|ing)\b/.test(text)
    ? 'Receive'
    : null;

  if (choiceFilter) return { choiceFilter, outcomeMode: 'toss_win' };

  if (/\b(?:also\s+)?(?:win|won)\s+the\s+game\b|\bgame\s+wins?\b/.test(text)) {
    return { choiceFilter: null, outcomeMode: 'game_win' };
  }
  if (/\b(?:lose|lost)\s+the\s+game\b|\bgame\s+loss(?:es)?\b/.test(text)) {
    return { choiceFilter: null, outcomeMode: 'game_loss' };
  }
  if (/\blost\b|\blose\b|\blosing\b|\bloss(es)?\b/.test(text)) {
    return { choiceFilter: null, outcomeMode: 'toss_loss' };
  }
  if (/\bwon\b|\bwins?\b|\bwinning\b/.test(text)) {
    return { choiceFilter: null, outcomeMode: 'toss_win' };
  }
  return { choiceFilter: null, outcomeMode: null };
}

function parseLocation(text: string, betweenMentions: string): 'home' | 'away' | null {
  const explicitAway = /\bon the road\b|\broad game\b|\baway\b/.test(text);
  const explicitHome = /\bat home\b|\bhome game\b|\bhosting\b|\bhosted\b/.test(text);
  if (explicitHome) return 'home';
  if (explicitAway) return 'away';

  // No explicit qualifier — fall back to what the connector between the two
  // team mentions implies ("in/at <opponent>" reads as playing at their place).
  if (/\b(in|at)\b/.test(betweenMentions)) return 'away';
  return null;
}

export function parseSearchQuery(raw: string, teams: Team[]): ParseResult {
  const text = raw.toLowerCase().trim();
  if (!text) {
    return { ok: false, error: 'Type a question — try something like "How many times have the Bills won the toss since 2015?"' };
  }

  const mentions = findTeamMentions(text, teams);
  if (mentions.length > 2) {
    return {
      ok: false,
      error: `Found more than two teams in that question. Try asking about one team, or one team versus another.`,
    };
  }

  const hasTeam = mentions.length > 0;
  const primary = hasTeam ? mentions[0] : null;
  const opponent = hasTeam ? mentions[1] ?? null : null;

  const between = primary && opponent ? text.slice(primary.index + primary.phrase.length, opponent.index) : '';
  const location = parseLocation(text, between);
  const season = parseSeason(text);
  const roundName = parseRound(text);
  const weekNumber = parseWeekNumber(text);
  const gameTypesResult = parseGameTypes(text);
  // A round name is a strict subset of Postseason — it wins over whatever
  // parseGameTypes guessed (or defaulted to).
  const gameTypes = roundName ? ['Postseason'] : gameTypesResult.gameTypes;
  const gameTypesExplicit = roundName ? true : gameTypesResult.explicit;
  const tossType: 'Regular' | 'Overtime' = /\bovertime\b|\bOT\b/i.test(raw) ? 'Overtime' : 'Regular';
  const { choiceFilter, outcomeMode } = parseOutcome(text);

  if (!hasTeam) {
    const hasScope = !!roundName || weekNumber != null || season.seasonDescribed || gameTypesExplicit;
    if (!hasScope) {
      return {
        ok: false,
        error: `That's pretty broad. Try adding a team, a season (e.g. "since 2015"), a week (e.g. "week 17"), or a round (e.g. "Super Bowl").`,
      };
    }
  }

  return {
    ok: true,
    query: {
      raw,
      primaryCodes: primary?.codes ?? null,
      primaryLabel: primary?.phrase ?? null,
      opponentCodes: opponent?.codes ?? null,
      opponentLabel: opponent?.phrase ?? null,
      location,
      seasonStart: season.seasonStart,
      seasonEnd: season.seasonEnd,
      lastNSeasons: season.lastNSeasons,
      seasonDescribed: season.seasonDescribed,
      gameTypes,
      gameTypesExplicit,
      tossType,
      choiceFilter,
      outcomeMode,
      roundName,
      weekNumber,
    },
  };
}
