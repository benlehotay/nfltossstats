import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/config';

export const metadata: Metadata = {
  title: 'Team Analytics',
  description:
    'Compare NFL coin toss win rates, defer trends, active streaks, and head-to-head breakdowns for all 32 teams. Filter by season range and game type.',
  keywords: [
    'NFL coin toss analytics',
    'coin toss win rate by team',
    'NFL defer rate',
    'coin toss streak',
    'NFL team statistics',
    'coin toss head to head',
  ],
  alternates: { canonical: `${SITE_URL}/analytics` },
  openGraph: {
    title: 'NFL Team Coin Toss Analytics | NFLTossStats.com',
    description:
      'Compare coin toss win rates, defer trends, and streaks across all 32 NFL teams.',
    url: `${SITE_URL}/analytics`,
    images: [{ url: `${SITE_URL}/opengraph-image` }],
  },
};

export default function AnalyticsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
