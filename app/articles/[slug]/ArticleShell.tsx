import Link from 'next/link';

const ALL_ARTICLES = [
  { slug: 'coin-toss-win-rate-rankings', label: 'Win Rate Rankings' },
  { slug: 'does-winning-nfl-coin-toss-matter', label: 'Does the Coin Toss Matter?' },
  { slug: 'nfl-coin-toss-streaks', label: 'Streak Leaderboard' },
  { slug: 'nfl-coin-toss-season-report', label: 'Season Report' },
  { slug: 'nfl-coin-toss-defer-strategy', label: 'Defer Strategy' },
  { slug: 'super-bowl-coin-toss-history', label: 'Super Bowl History' },
];

interface ArticleShellProps {
  slug: string;
  title: string;
  firstSeason: number;
  children: React.ReactNode;
  jsonLd?: Record<string, unknown>;
}

export default function ArticleShell({
  slug,
  title,
  firstSeason,
  children,
  jsonLd,
}: ArticleShellProps) {
  const related = ALL_ARTICLES.filter(a => a.slug !== slug);

  const schema = jsonLd ?? {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    dateModified: new Date().toISOString(),
    publisher: {
      '@type': 'Organization',
      name: 'NFLTossStats.com',
      url: 'https://www.nfltossstats.com',
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `https://www.nfltossstats.com/articles/${slug}`,
    },
  };

  return (
    <div className="min-h-screen bg-[#0a0e27]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />

      <div className="w-full max-w-3xl mx-auto px-4 md:px-6 py-10">
        {/* Breadcrumb */}
        <div className="mb-6">
          <Link
            href="/"
            className="text-xs text-gray-600 hover:text-gray-400 transition-colors"
            style={{ fontFamily: 'var(--font-barlow), sans-serif' }}
          >
            ← NFLTossStats.com
          </Link>
        </div>

        {/* Headline */}
        <h1
          className="text-white leading-tight mb-3"
          style={{
            fontFamily: 'var(--font-bebas), var(--font-barlow), sans-serif',
            fontSize: 'clamp(2.2rem, 6vw, 3.5rem)',
            letterSpacing: '0.02em',
          }}
        >
          {title}
        </h1>

        {/* Subhead */}
        <p
          className="text-[11px] text-gray-600 mb-8 uppercase tracking-widest"
          style={{ fontFamily: 'var(--font-barlow), sans-serif' }}
        >
          Data updated daily · Regular season &amp; postseason · Since {firstSeason}
        </p>

        {/* Article body */}
        {children}

        {/* More Analysis */}
        <div className="mt-12 pt-8 border-t border-gray-800">
          <p
            className="text-[10px] text-gray-600 uppercase tracking-widest mb-4"
            style={{ fontFamily: 'var(--font-barlow), sans-serif' }}
          >
            More Analysis
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {related.map(a => (
              <Link
                key={a.slug}
                href={`/articles/${a.slug}`}
                className="text-xs text-gray-500 hover:text-blue-400 transition-colors"
              >
                {a.label} →
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
