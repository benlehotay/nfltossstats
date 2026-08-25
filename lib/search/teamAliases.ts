import { Team } from '@/lib/types';

// Hand-curated because the `teams` table has no nickname column and its
// `city` values are stadium-municipality names, not what people actually
// type ("Glendale" for the Cardinals, "Eastern New Jersey" for both NY
// teams, "Inglewood" for both LA teams). Relocated franchises (Raiders,
// Chargers, Rams) get separate defunct rows in the DB per era (OAK/LV,
// SD/LAC, STL/LAR) — a nickname search for "Raiders" intentionally matches
// BOTH codes; season filtering downstream naturally excludes the wrong era
// without any extra logic here.
const ALIASES: Record<string, string[]> = {
  ARI: ['cardinals', 'cards', 'arizona'],
  ATL: ['falcons', 'atlanta'],
  BAL: ['ravens', 'baltimore'],
  BUF: ['bills', 'buffalo'],
  CAR: ['panthers', 'carolina'],
  CHI: ['bears', 'chicago'],
  CIN: ['bengals', 'cincinnati'],
  CLE: ['browns', 'cleveland'],
  DAL: ['cowboys', 'dallas'],
  DEN: ['broncos', 'denver'],
  DET: ['lions', 'detroit'],
  GB: ['packers', 'pack', 'green bay'],
  HOU: ['texans', 'houston'],
  IND: ['colts', 'indianapolis', 'indy'],
  JAX: ['jaguars', 'jags', 'jacksonville'],
  KC: ['chiefs', 'kansas city'],
  LAC: ['chargers', 'bolts'],
  LAR: ['rams'],
  LV: ['raiders', 'las vegas', 'vegas'],
  MIA: ['dolphins', 'fins', 'miami'],
  MIN: ['vikings', 'vikes', 'minnesota'],
  NE: ['patriots', 'pats', 'new england'],
  NO: ['saints', 'new orleans'],
  NYG: ['giants'],
  NYJ: ['jets'],
  OAK: ['raiders', 'oakland'],
  PHI: ['eagles', 'philadelphia', 'philly'],
  PIT: ['steelers', 'pittsburgh'],
  SD: ['chargers', 'san diego'],
  SEA: ['seahawks', 'hawks', 'seattle'],
  SF: ['49ers', 'niners', 'san francisco'],
  STL: ['rams', 'st. louis', 'st louis'],
  TB: ['buccaneers', 'bucs', 'tampa bay', 'tampa'],
  TEN: ['titans', 'tennessee'],
  WAS: ['commanders', 'redskins', 'football team', 'washington'],
};

export interface AliasEntry {
  phrase: string; // lowercase, space-separated
  codes: string[];
}

// Sorted longest-phrase-first so greedy matching prefers "new england
// patriots" over "patriots" over "ne", and multi-word nicknames over
// single-word ones sharing a prefix.
export function buildAliasIndex(teams: Team[]): AliasEntry[] {
  const codesByPhrase = new Map<string, Set<string>>();

  const add = (phrase: string, code: string) => {
    const key = phrase.toLowerCase().trim();
    if (!key) return;
    if (!codesByPhrase.has(key)) codesByPhrase.set(key, new Set());
    codesByPhrase.get(key)!.add(code);
  };

  for (const team of teams) {
    add(team.abbreviation, team.abbreviation);
    add(team.name, team.abbreviation);
    const mascot = team.name.split(' ').slice(1).join(' '); // "Buffalo Bills" -> "Bills"
    add(mascot, team.abbreviation);
  }

  for (const [code, phrases] of Object.entries(ALIASES)) {
    for (const phrase of phrases) add(phrase, code);
  }

  return Array.from(codesByPhrase.entries())
    .map(([phrase, codes]) => ({ phrase, codes: Array.from(codes) }))
    .sort((a, b) => b.phrase.length - a.phrase.length);
}
