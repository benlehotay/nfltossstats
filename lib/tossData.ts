/**
 * Compact wire format for the full toss/game dataset.
 *
 * Every interactive page (Records, Analytics, Matchup, Search) filters the full
 * history in the browser. Sending it as arrays of objects repeated every key name
 * and every team code ~18,000 times (≈3.9 MB per page). This format stores each
 * game once as a short array, refers to teams/venues/rounds by index, and is
 * decoded back into the usual Toss[] / Game[] shapes on arrival, so components
 * don't change. Roughly 0.5 MB raw / under 100 KB compressed.
 *
 * Isomorphic: imported by server code (encode) and client components (decode).
 */
import type { Toss, Game } from './types';

export const DATASET_VERSION = 1;

const GAME_TYPES = ['Preseason', 'Regular Season', 'Postseason'] as const;
const TOSS_TYPES = ['Regular', 'Overtime'] as const;

// [game_id, season, week, gameTypeIdx, game_date, homeIdx, awayIdx, homeScore, awayScore, venueIdx, roundIdx]
type GameRow = [string, number, number, number, string, number, number, number | null, number | null, number, number];
// [gameRowIdx, tossTypeIdx, winnerIdx, loserIdx, choiceIdx]
type TossRow = [number, number, number, number, number];

export interface CompactDataset {
  v: number;
  teams: string[];
  choices: string[];
  rounds: string[];
  venues: [string | null, string | null, string | null][]; // [venue, city, state]
  games: GameRow[];
  tosses: TossRow[];
}

/** Row shapes as read from Supabase. */
export interface DbToss {
  game_id: string;
  toss_type: string;
  winner: string;
  loser: string;
  winner_choice: string | null;
  game_date: string | null;
  round_name: string | null;
}

export interface DbGame {
  game_id: string;
  season: number;
  week: number;
  game_type: string;
  date: string | null;     // UTC kickoff timestamp
  home_team: string;
  away_team: string;
  home_score: number | null;
  away_score: number | null;
  venue: string | null;
  city: string | null;
  state: string | null;
}

function indexer<T>(keyOf: (v: T) => string = v => String(v)) {
  const list: T[] = [];
  const pos = new Map<string, number>();
  return {
    list,
    idx(v: T): number {
      const k = keyOf(v);
      let i = pos.get(k);
      if (i === undefined) { i = list.length; list.push(v); pos.set(k, i); }
      return i;
    },
  };
}

export function encodeDataset(dbTosses: DbToss[], dbGames: DbGame[]): CompactDataset {
  const teams = indexer<string>();
  const choices = indexer<string>();
  const rounds = indexer<string>();
  const venues = indexer<[string | null, string | null, string | null]>(v => v.join('\u0000'));

  // Game facts come from `games`; the local game date and playoff round come from
  // the game's tosses (games.date is a UTC timestamp, so night games read a day late).
  const tossesByGame = new Map<string, DbToss[]>();
  for (const t of dbTosses) {
    const list = tossesByGame.get(t.game_id);
    if (list) list.push(t); else tossesByGame.set(t.game_id, [t]);
  }

  const gameIdx = new Map<string, number>();
  const games: GameRow[] = [];
  for (const g of dbGames) {
    const gt = tossesByGame.get(g.game_id);
    if (!gt) continue; // a game with no toss can't appear anywhere on the site
    const reg = gt.find(t => t.toss_type === 'Regular') ?? gt[0];
    const date = reg.game_date ?? (g.date ?? '').slice(0, 10);
    const hasVenue = g.venue || g.city || g.state;
    gameIdx.set(g.game_id, games.length);
    games.push([
      g.game_id, g.season, g.week, Math.max(0, GAME_TYPES.indexOf(g.game_type as typeof GAME_TYPES[number])),
      date, teams.idx(g.home_team), teams.idx(g.away_team), g.home_score, g.away_score,
      hasVenue ? venues.idx([g.venue, g.city, g.state]) : -1,
      reg.round_name ? rounds.idx(reg.round_name) : -1,
    ]);
  }

  const tosses: TossRow[] = [];
  for (const t of dbTosses) {
    const gi = gameIdx.get(t.game_id);
    if (gi === undefined) continue;
    tosses.push([
      gi,
      t.toss_type === 'Overtime' ? 1 : 0,
      teams.idx(t.winner),
      teams.idx(t.loser),
      t.winner_choice ? choices.idx(t.winner_choice) : -1,
    ]);
  }

  return {
    v: DATASET_VERSION,
    teams: teams.list,
    choices: choices.list,
    rounds: rounds.list,
    venues: venues.list,
    games,
    tosses,
  };
}

export interface Dataset {
  tosses: Toss[]; // newest first; Regular before Overtime within a game
  games: Game[];
}

export function decodeDataset(c: CompactDataset): Dataset {
  const games: Game[] = c.games.map(r => {
    const v = r[9] >= 0 ? c.venues[r[9]] : null;
    return {
      game_id: r[0],
      season: r[1],
      week: r[2],
      game_type: GAME_TYPES[r[3]],
      game_date: r[4],
      home_team: c.teams[r[5]],
      away_team: c.teams[r[6]],
      home_score: r[7],
      away_score: r[8],
      venue: v?.[0] ?? undefined,
      city: v?.[1] ?? undefined,
      state: v?.[2] ?? undefined,
    };
  });

  const tosses: Toss[] = c.tosses.map(r => {
    const g = c.games[r[0]];
    const round = g[10] >= 0 ? c.rounds[g[10]] : undefined;
    return {
      game_id: g[0],
      season: g[1],
      week: g[2],
      game_date: g[4],
      game_type: GAME_TYPES[g[3]],
      toss_type: TOSS_TYPES[r[1]],
      winner: c.teams[r[2]],
      loser: c.teams[r[3]],
      winner_choice: r[4] >= 0 ? c.choices[r[4]] : '',
      ...(round ? { round_name: round } : {}),
    };
  });

  tosses.sort((a, b) =>
    b.season - a.season ||
    b.week - a.week ||
    (b.game_date < a.game_date ? -1 : b.game_date > a.game_date ? 1 : 0) ||
    String(a.game_id).localeCompare(String(b.game_id)) ||
    (a.toss_type === 'Regular' ? -1 : 1) - (b.toss_type === 'Regular' ? -1 : 1)
  );

  return { tosses, games };
}
