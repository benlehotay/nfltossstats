import Link from 'next/link';
import { SITE_URL } from '@/lib/config';
import ShareButton from '@/components/shared/ShareButton';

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
  const schema = jsonLd ?? {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    dateModified: new Date().toISOString(),
    publisher: {
      '@type': 'Organization',
      name: 'NFLTossStats.com',
      url: SITE_URL,
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `${SITE_URL}/articles/${slug}`,
    },
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'NFL Toss Stats',
        item: SITE_URL,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: title,
        item: `${SITE_URL}/articles/${slug}`,
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#0a0e27]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <article className="w-full max-w-3xl mx-auto px-4 md:px-6 py-10">
        {/* Breadcrumb */}
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/"
            className="text-xs text-gray-600 hover:text-gray-400 transition-colors"
            style={{ fontFamily: 'var(--font-barlow), sans-serif' }}
          >
            ← NFL Toss Stats
          </Link>
          <ShareButton
            title={title}
            url={`${SITE_URL}/articles/${slug}`}
            className="px-3 py-1.5 bg-[#1a1f3a] border border-gray-700 hover:border-gray-500 text-gray-300 text-xs font-medium rounded-lg transition"
          />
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
      </article>
    </div>
  );
}
