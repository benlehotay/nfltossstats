import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { Toss, Game, Team } from './types';
import { CompactDataset, Dataset, DbGame, DbToss, decodeDataset, encodeDataset } from './tossData';

// Minimal toss shape for article-level computations (heavier than RankingToss, lighter than full Toss)
export interface TossLite {
  game_id: string | number;
  season: number;
  week: number;
  game_date: string;
  game_type: string;
  toss_type: string;
  winner: string;
  loser: string;
  winner_choice: string;
  round_name?: string;
}

// Minimal game shape needed for correlation analysis
export interface GameLite {
  game_id: string | number;
  home_team: string;
  away_team: string;
  home_score: number | null;
  away_score: number | null;
  game_type: string;
  season: number;
}

// Postseason toss with round info for Super Bowl article
export interface PostseasonToss extends TossLite {
  round_name?: string;
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
// Read-only public key: either the new publishable key (sb_publishable_...) or the legacy anon JWT.
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// New sb_ keys are not JWTs and must only travel in `apikey`; legacy JWTs also go in Authorization.
const headers: Record<string, string> = SUPABASE_ANON_KEY.startsWith('sb_')
  ? { apikey: SUPABASE_ANON_KEY }
  : { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` };

const DAY = 86400;

/**
 * Read a whole table, page by page. PostgREST caps rows per response (the
 * project's max-rows setting), so ask for an exact count and keep requesting
 * ranges until we have every row. Ordered by a unique key so pages are stable.
 */
async function selectAll<T>(table: string, select: string, orderBy: string): Promise<T[]> {
  const out: T[] = [];
  const PAGE = 1000;
  for (let from = 0; ; from += PAGE) {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/${table}?select=${select}&order=${orderBy}`,
      {
        headers: { ...headers, Range: `${from}-${from + PAGE - 1}`, Prefer: 'count=exact' },
        // The result is cached once, compactly, by fetchDataset below; caching each
        // raw page as well would only duplicate it.
        cache: 'no-store',
      }
    );
    if (!res.ok) throw new Error(`Failed to fetch ${table}: ${res.status} ${res.statusText}`);
    const rows: T[] = await res.json();
    out.push(...rows);
    const total = Number(res.headers.get('content-range')?.split('/')[1]);
    if (rows.length === 0 || (Number.isFinite(total) ? out.length >= total : rows.length < PAGE)) return out;
  }
}

/**
 * The entire toss + game history in compact form (see lib/tossData.ts).
 * Fetched from Supabase at most once a day and shared by every page, instead of
 * each page pulling ~5 MB of raw rows that were too big for Next's data cache.
 */
export const fetchDataset = unstable_cache(
  async (): Promise<CompactDataset> => {
    const [tosses, games] = await Promise.all([
      selectAll<DbToss>('coin_tosses', 'game_id,toss_type,winner,loser,winner_choice,game_date,round_name', 'id'),
      selectAll<DbGame>('games', 'game_id,season,week,game_type,date,home_team,away_team,home_score,away_score,venue,city,state', 'game_id'),
    ]);
    return encodeDataset(tosses, games);
  },
  ['toss-dataset-v1'],
  { revalidate: DAY, tags: ['toss-dataset'] }
);

/** Decoded dataset for server-side computation (decoded once per request). */
export const fetchAllData = cache(async (): Promise<Dataset> => decodeDataset(await fetchDataset()));

/** One team's tosses (newest first) and games, cut from the shared dataset. */
export async function fetchTeamData(abbr: string): Promise<{ tosses: Toss[]; games: Game[] }> {
  const { tosses, games } = await fetchAllData();
  return {
    tosses: tosses.filter(t => t.winner === abbr || t.loser === abbr),
    games: games.filter(g => g.home_team === abbr || g.away_team === abbr),
  };
}

// Fetch all teams. Small payload (35 rows); fine to reuse across pages.
export async function fetchTeams(): Promise<Team[]> {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/teams?select=*&order=abbreviation`,
    { headers, next: { revalidate: DAY, tags: ['teams'] } }
  );
  if (!res.ok) throw new Error(`Failed to fetch teams: ${res.statusText}`);
  return res.json();
}
