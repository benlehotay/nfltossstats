import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE_URL } from '@/lib/config';

export const metadata: Metadata = {
  title: 'About & Methodology',
  description: 'What NFLTossStats.com is, where the coin toss data comes from, how often it updates, and the site\'s relationship to the NFL.',
  keywords: ['nfl coin toss data source', 'nfl coin toss methodology', 'gsis game books'],
  alternates: { canonical: `${SITE_URL}/about` },
  openGraph: {
    title: 'About NFLTossStats.com',
    description: 'How the coin toss data is sourced, verified, and updated.',
    url: `${SITE_URL}/about`,
    images: [{ url: `${SITE_URL}/opengraph-image` }],
  },
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#0a0e27]">
      <article className="w-full max-w-2xl mx-auto px-4 md:px-6 py-10">
        <div className="mb-6">
          <Link
            href="/"
            className="text-xs text-gray-600 hover:text-gray-400 transition-colors"
            style={{ fontFamily: 'var(--font-barlow), sans-serif' }}
          >
            ← NFL Toss Stats
          </Link>
        </div>

        <h1
          className="text-white leading-tight mb-8"
          style={{
            fontFamily: 'var(--font-bebas), var(--font-barlow), sans-serif',
            fontSize: 'clamp(2.2rem, 6vw, 3.5rem)',
            letterSpacing: '0.02em',
          }}
        >
          About &amp; Methodology
        </h1>

        <div className="space-y-8 text-gray-300 leading-relaxed">
          <section>
            <h2 className="text-white text-lg font-bold mb-2" style={{ fontFamily: 'var(--font-barlow), sans-serif' }}>
              What this site is
            </h2>
            <p>
              NFLTossStats.com is an independent fan site and is not affiliated with, endorsed by, or
              sponsored by the National Football League (NFL) or any of its member clubs. It exists to
              answer one specific, oddly-hard-to-find question — who wins the coin toss, how often, and
              what teams do with it — for every team, every season, every game type.
            </p>
          </section>

          <section>
            <h2 className="text-white text-lg font-bold mb-2" style={{ fontFamily: 'var(--font-barlow), sans-serif' }}>
              Where the data comes from
            </h2>
            <p>
              Every coin toss result comes from official NFL GSIS game books — the league&rsquo;s own
              post-game statistical record for each game. Coverage is cross-checked season by season
              against the full schedule to catch missing or misfiled games, rather than assuming a
              downloaded file is complete just because it exists.
            </p>
          </section>

          <section>
            <h2 className="text-white text-lg font-bold mb-2" style={{ fontFamily: 'var(--font-barlow), sans-serif' }}>
              How often it updates
            </h2>
            <p>
              Pages refresh on a 24-hour cycle, so results from a game typically show up here within a
              day of being filed.
            </p>
          </section>

          <section>
            <h2 className="text-white text-lg font-bold mb-2" style={{ fontFamily: 'var(--font-barlow), sans-serif' }}>
              What&rsquo;s covered
            </h2>
            <p>
              All 32 active NFL franchises, every season present in GSIS records, across preseason,
              regular season, postseason, and overtime tosses.
            </p>
          </section>

          <section>
            <h2 className="text-white text-lg font-bold mb-2" style={{ fontFamily: 'var(--font-barlow), sans-serif' }}>
              Explore it
            </h2>
            <p>
              Start with <Link href="/search" className="text-blue-400 hover:text-blue-300 underline">Search</Link> to
              ask a specific question in plain English, or browse{' '}
              <Link href="/analytics" className="text-blue-400 hover:text-blue-300 underline">Team Analytics</Link>{' '}
              for a full breakdown by team.
            </p>
          </section>
        </div>
      </article>
    </div>
  );
}
