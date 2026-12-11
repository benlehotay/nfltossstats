import { Toss, Game, Team } from './types';
import { RankingToss } from './teamSummary';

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
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const headers = {
  'apikey': SUPABASE_ANON_KEY,
  'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
};

// Fetch only the tosses involving a specific team (winner or loser).
// Used server-side with Next.js fetch caching (revalidate = 1 day).
export async function fetchTeamTosses(abbr: string): Promise<Toss[]> {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/coin_tosses?select=*&or=(winner.eq.${abbr},loser.eq.${abbr})&order=season.desc,week.desc`,
    { headers, next: { revalidate: 86400 } }
  );
  if (!res.ok) throw new Error(`Failed to fetch tosses for ${abbr}: ${res.statusText}`);
  return res.json();
}

// Fetch only the games involving a specific team (home or away).
export async function fetchTeamGames(abbr: string): Promise<Game[]> {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/games?select=*&or=(home_team.eq.${abbr},away_team.eq.${abbr})`,
    { headers, next: { revalidate: 86400 } }
  );
  if (!res.ok) throw new Error(`Failed to fetch games for ${abbr}: ${res.statusText}`);
  return res.json();
}

// Fetch only the 4 columns needed to compute league-wide rankings.
// Much lighter than fetching all columns for all tosses (~500KB vs ~4MB).
export async function fetchTossesForRankings(): Promise<RankingToss[]> {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/coin_tosses?select=season,winner,loser,winner_choice,toss_type`,
    { headers, next: { revalidate: 86400 } }
  );
  if (!res.ok) throw new Error(`Failed to fetch ranking data: ${res.statusText}`);
  return res.json();
}

// Fetch every toss (full shape, incl. round_name) for the site-wide views
// (Records, Analytics, Matchup Explorer, homepage). Field-limited + cached,
// unlike the old client-side fetchTosses() in lib/supabase.ts which pulled
// select=* with no cache and ran on every route via the root-layout provider.
export async function fetchAllTosses(): Promise<Toss[]> {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/coin_tosses?select=game_id,season,week,game_date,game_type,toss_type,winner,loser,winner_choice,round_name&order=season.desc,week.desc`,
    { headers, next: { revalidate: 86400 } }
  );
  if (!res.ok) throw new Error(`Failed to fetch all tosses: ${res.statusText}`);
  return res.json();
}

// Fetch every game (full shape). Same field set as the client-side
// fetchGames() it replaces, just cached and server-side.
export async function fetchAllGames(): Promise<Game[]> {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/games?select=*`,
    { headers, next: { revalidate: 86400 } }
  );
  if (!res.ok) throw new Error(`Failed to fetch all games: ${res.statusText}`);
  return res.json();
}

// Fetch all teams. Small payload (32 rows); fine to reuse across pages.
export async function fetchTeams(): Promise<Team[]> {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/teams?select=*&order=abbreviation`,
    { headers, next: { revalidate: 86400 } }
  );
  if (!res.ok) throw new Error(`Failed to fetch teams: ${res.statusText}`);
  return res.json();
}

// Fetch all tosses with season/week/game_type — used by article pages.
// Heavier than fetchTossesForRankings but lighter than full Toss (~500KB vs ~4MB).
export async function fetchAllTossesLite(): Promise<TossLite[]> {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/coin_tosses?select=game_id,season,week,game_date,game_type,toss_type,winner,loser,winner_choice,round_name&order=season.asc,week.asc`,
    { headers, next: { revalidate: 86400 } }
  );
  if (!res.ok) throw new Error(`Failed to fetch all tosses lite: ${res.statusText}`);
  return res.json();
}

// Fetch all games (minimal columns) for correlation analysis in Article 2.
export async function fetchAllGamesLite(): Promise<GameLite[]> {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/games?select=game_id,home_team,away_team,home_score,away_score,game_type,season`,
    { headers, next: { revalidate: 86400 } }
  );
  if (!res.ok) throw new Error(`Failed to fetch all games lite: ${res.statusText}`);
  return res.json();
}

// Fetch postseason tosses with round_name — used by the Super Bowl article.
export async function fetchPostseasonTosses(): Promise<PostseasonToss[]> {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/coin_tosses?select=game_id,season,week,game_type,toss_type,winner,loser,winner_choice,round_name&game_type=eq.Postseason&order=season.desc,week.desc`,
    { headers, next: { revalidate: 86400 } }
  );
  if (!res.ok) throw new Error(`Failed to fetch postseason tosses: ${res.statusText}`);
  return res.json();
}
