import Link from 'next/link';
import { ARTICLES, NFL_TEAMS } from '@/lib/config';


export default function Footer() {
  return (
    <footer className="bg-[#0a0e27]">
      <div className="max-w-5xl mx-auto px-4 md:px-6 border-t border-gray-800/40 pt-5 pb-6">
        <p
          className="text-[10px] text-gray-500 uppercase tracking-widest mb-3"
          style={{ fontFamily: 'var(--font-barlow), sans-serif' }}
        >
          NFL Coin Toss Analysis
        </p>
        <div className="flex flex-wrap gap-x-5 gap-y-1.5 mb-3">
          <Link
            href="/about"
            className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
          >
            About &amp; Methodology
          </Link>
          <Link
            href="/teams"
            className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
          >
            All Teams
          </Link>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-1.5 mb-5">
          {ARTICLES.map(({ slug, label }) => (
            <Link
              key={slug}
              href={`/articles/${slug}`}
              className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
            >
              {label}
            </Link>
          ))}
        </div>
        <p
          className="text-[10px] text-gray-500 uppercase tracking-widest mb-2"
          style={{ fontFamily: 'var(--font-barlow), sans-serif' }}
        >
          Team Coin Toss Stats
        </p>
        <nav aria-label="Team pages" className="flex flex-wrap gap-x-3 gap-y-1 mb-5">
          {NFL_TEAMS.map(abbr => (
            <Link
              key={abbr}
              href={`/team/${abbr}`}
              className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
            >
              {abbr}
            </Link>
          ))}
        </nav>
        <p className="text-[11px] text-gray-500 leading-relaxed">
          NFLTossStats.com is an independent fan site and is not affiliated with, endorsed by, or
          sponsored by the National Football League (NFL) or any of its member clubs. All data is
          sourced from publicly available NFL game records. NFL team names, logos, and trademarks
          are the property of their respective owners.
        </p>
      </div>
    </footer>
  );
}
