// Live schedule/score data for the "This Week" page — deliberately separate
// from lib/supabase-server.ts. This talks to ESPN's unofficial scoreboard
// endpoint, not our own database, and has a completely different
// reliability profile: it can go down, change shape, or block a caller with
// no notice, and callers must be able to fail gracefully without touching
// the historical (Supabase-backed) half of the page.
//
// Must be called from the browser, not from a Next.js server component —
// a server-side fetch to this same endpoint from this sandboxed dev
// environment returned 403 Forbidden (Akamai bot-management blocking a
// datacenter IP range), while a client-side fetch from a real visitor's
// browser doesn't hit that same block.

const ESPN_SCOREBOARD_URL = 'https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard';

// ESPN's team abbreviations don't all match this site's own scheme. Could
// not be verified live (same block noted above) — add entries here as real
// mismatches are spotted on a live run.
const ESPN_TEAM_CODE_MAP: Record<string, string> = {
  WSH: 'WAS',
};

function translateTeamCode(espnCode: string): string {
  return ESPN_TEAM_CODE_MAP[espnCode] ?? espnCode;
}

const SEASON_TYPE_MAP: Record<number, string> = {
  1: 'Preseason',
  2: 'Regular Season',
  3: 'Postseason',
};

export interface LiveMatchup {
  espnGameId: string;
  season: number;
  week: number;
  gameType: string;
  homeTeam: string;
  awayTeam: string;
  homeScore: number | null;
  awayScore: number | null;
  status: string;       // ESPN's raw status name, e.g. STATUS_SCHEDULED / STATUS_IN_PROGRESS / STATUS_FINAL
  statusDetail: string;  // human-readable, e.g. "Sun 1:00 PM" or "Q3 4:32" or "Final"
  kickoff: string;       // ISO date string
}

function parseScore(raw: unknown): number | null {
  if (raw == null || raw === '') return null;
  const n = Number(raw);
  return Number.isNaN(n) ? null : n;
}

// The slice of ESPN's scoreboard payload we read. Everything is optional because the
// endpoint is unofficial and can change shape without notice.
interface EspnCompetitor {
  homeAway?: string;
  score?: unknown;
  team?: { abbreviation?: string };
}

interface EspnEvent {
  id?: string | number;
  date?: string;
  season?: { year?: number; type?: number };
  week?: { number?: number };
  competitions: {
    competitors?: EspnCompetitor[];
    status?: { type?: { name?: string; shortDetail?: string } };
  }[];
}

function parseEvent(event: EspnEvent): LiveMatchup | null {
  try {
    const comp = event.competitions[0];
    const competitors = comp.competitors ?? [];
    const home = competitors.find(c => c.homeAway === 'home') ?? competitors[0];
    const away = competitors.find(c => c.homeAway === 'away') ?? competitors[1];
    if (!home || !away) return null;

    return {
      espnGameId: String(event.id ?? ''),
      season: event.season?.year ?? new Date().getFullYear(),
      week: event.week?.number ?? 0,
      gameType: SEASON_TYPE_MAP[event.season?.type ?? 2] ?? 'Regular Season',
      homeTeam: translateTeamCode(home.team?.abbreviation ?? ''),
      awayTeam: translateTeamCode(away.team?.abbreviation ?? ''),
      homeScore: parseScore(home.score),
      awayScore: parseScore(away.score),
      status: comp.status?.type?.name ?? 'STATUS_SCHEDULED',
      statusDetail: comp.status?.type?.shortDetail ?? '',
      kickoff: event.date ?? '',
    };
  } catch {
    return null;
  }
}

/** Fetches the current week's NFL scoreboard. Must be called client-side.
 * Throws on network/HTTP failure — callers must catch and degrade gracefully. */
export async function fetchLiveWeek(): Promise<LiveMatchup[]> {
  const res = await fetch(ESPN_SCOREBOARD_URL, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`ESPN scoreboard request failed: ${res.status}`);
  }
  const data = await res.json();
  const events: EspnEvent[] = Array.isArray(data?.events) ? data.events : [];
  return events
    .map(parseEvent)
    .filter((m): m is LiveMatchup => m !== null);
}
