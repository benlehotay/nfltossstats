import Link from 'next/link';
import type { Team, Toss } from '@/lib/types';
import { ARTICLES, NFL_TEAMS } from '@/lib/config';

// Relocated franchises are stored under their old code for those seasons.
const FORMER_CODES: Record<string, string[]> = { LV: ['OAK'], LAC: ['SD'], LAR: ['STL'] };

/**
 * Server-rendered links from a team page to its division rivals (with the
 * head-to-head opening-toss record) and to related articles. Gives readers a
 * next step and gives search engines a crawl path between team pages.
 */
export default function TeamRelatedLinks({ team, teams, tosses }: { team: Team; teams: Team[]; tosses: Toss[] }) {
  const current = new Set<string>(NFL_TEAMS);
  const rivals = teams
    .filter(t => current.has(t.abbreviation) && t.abbreviation !== team.abbreviation
      && t.conference === team.conference && t.division === team.division)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(rival => {
      const codes = new Set([rival.abbreviation, ...(FORMER_CODES[rival.abbreviation] ?? [])]);
      let won = 0, lost = 0;
      for (const t of tosses) {
        if (t.toss_type !== 'Regular') continue;
        if (t.winner === team.abbreviation && codes.has(t.loser)) won++;
        else if (codes.has(t.winner) && t.loser === team.abbreviation) lost++;
      }
      return { rival, won, lost };
    });

  const heading = 'text-[11px] text-gray-400 uppercase tracking-widest mb-3';
  const headingFont = { fontFamily: 'var(--font-barlow), sans-serif' };

  return (
    <section aria-label="Related pages" className="bg-[#0a0e27]">
      <div className="max-w-5xl mx-auto px-4 md:px-6 py-8 grid gap-8 md:grid-cols-2">
        {rivals.length > 0 && (
          <div>
            <h2 className={heading} style={headingFont}>
              {team.conference} {team.division} rivals: opening coin toss record
            </h2>
            <ul className="space-y-2">
              {rivals.map(({ rival, won, lost }) => (
                <li key={rival.abbreviation}>
                  <Link
                    href={`/team/${rival.abbreviation}`}
                    className="flex items-center justify-between rounded-lg border border-gray-800 px-4 py-2.5 text-sm text-gray-300 hover:border-gray-600 hover:text-white transition-colors"
                  >
                    <span>{rival.name} coin toss stats</span>
                    <span className="text-gray-500 tabular-nums">
                      {team.abbreviation} {won}–{lost}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div>
          <h2 className={heading} style={headingFont}>Related reading</h2>
          <ul className="space-y-2">
            {ARTICLES.map(({ slug, label }) => (
              <li key={slug}>
                <Link
                  href={`/articles/${slug}`}
                  className="block rounded-lg border border-gray-800 px-4 py-2.5 text-sm text-gray-300 hover:border-gray-600 hover:text-white transition-colors"
                >
                  {label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/teams"
                className="block rounded-lg border border-gray-800 px-4 py-2.5 text-sm text-gray-300 hover:border-gray-600 hover:text-white transition-colors"
              >
                All 32 teams
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
